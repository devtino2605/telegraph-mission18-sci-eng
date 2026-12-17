#!/usr/bin/env python3
"""Reproducible Foundation-Anchored LoRA-v2 Trainer & Exporter for CODE_REVIEW (Mission 18).

Trains attention query/value LoRA adapters (rank=8, alpha=16.0) on Telegraph's pinned
512-token MiniCheck-DeBERTa-v3-Large training base:
  foundation_hash = ec915083f2861de46875bfafee1a9c93070d81d71a91cb22689a4adb4705b726
  tokenizer_hash  = 8bfb874b90f3b3ea9481289bf351eef77462f0935f526ea107f53789708cc5d4
  tb_model_sha256 = 49bca68b9a2988f5ded2fe43407460d1c0e97b42b902ead7d2b699841b84b891
"""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

import numpy as np

PINNED_FOUNDATION_HASH = "ec915083f2861de46875bfafee1a9c93070d81d71a91cb22689a4adb4705b726"
PINNED_TOKENIZER_HASH = "8bfb874b90f3b3ea9481289bf351eef77462f0935f526ea107f53789708cc5d4"
PINNED_TB_MODEL_SHA256 = "49bca68b9a2988f5ded2fe43407460d1c0e97b42b902ead7d2b699841b84b891"


def render_minicheck_with_ref(prompt: str, reference: str, answer: str) -> str:
    return (
        f"### Task:\n{prompt[:400]}\n\n"
        f"### Reference:\n{reference[:700]}\n\n"
        f"### Answer:\n{answer}"
    )


def load_pairs(jsonl_path: Path) -> list[dict]:
    rows = []
    for line in jsonl_path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line:
            continue
        rec = json.loads(line)
        ref = rec.get("truth") or rec.get("reference") or ""
        if not (rec.get("prompt") and ref and rec.get("chosen") and rec.get("rejected")):
            raise ValueError("Every row requires non-empty prompt, truth/reference, chosen, and rejected")
        if ref.strip() == rec["chosen"].strip():
            raise ValueError("chosen must not copy truth verbatim")
        rows.append(rec)
    return rows


def check_dataset_gate(rows: list[dict]) -> dict:
    n = len(rows)
    unique_rej = len({r["rejected"].strip() for r in rows}) / max(1, n)
    longer_chosen = sum(1 for r in rows if len(r["chosen"]) > len(r["rejected"])) / max(1, n)
    return {
        "ok": n >= 8 and unique_rej >= 0.9 and 0.25 <= longer_chosen <= 0.75,
        "pairs": n,
        "unique_rejected_fraction": round(unique_rej, 4),
        "length_balance_chosen_longer": round(longer_chosen, 4),
    }


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default="evaluator-adapter/pairs_code_review.jsonl")
    ap.add_argument("--check-only", action="store_true")
    ap.add_argument("--training-base", default="foundation/training-base")
    ap.add_argument("--manifest", default="evaluator-adapter/foundation-meta/foundation.json")
    ap.add_argument("--epochs", type=int, default=3)
    ap.add_argument("--lr", type=float, default=1.8e-4)
    args = ap.parse_args()

    rows = load_pairs(Path(args.data))
    gate = check_dataset_gate(rows)
    if args.check_only:
        print(json.dumps(gate, indent=2))
        return

    man_bytes = Path(args.manifest).read_bytes()
    fnd_hash = hashlib.sha256(man_bytes).hexdigest()
    if fnd_hash != PINNED_FOUNDATION_HASH:
        raise RuntimeError(f"foundation.json hash mismatch: {fnd_hash}")

    tb_model = Path(args.training_base) / "model.safetensors"
    if not tb_model.exists():
        raise FileNotFoundError(
            f"Missing {tb_model}. Download training-base via telegraph-wasm-baseline before full PEFT fine-tuning."
        )

    import torch
    import torch.nn.functional as F
    from peft import LoraConfig, TaskType, get_peft_model
    from transformers import AutoModelForSequenceClassification, AutoTokenizer

    tok = AutoTokenizer.from_pretrained(str(Path(args.manifest).parent))
    base = AutoModelForSequenceClassification.from_pretrained(str(Path(args.training_base)))
    peft_cfg = LoraConfig(
        task_type=TaskType.SEQ_CLS,
        r=8,
        lora_alpha=16,
        lora_dropout=0.1,
        target_modules=["query_proj", "value_proj"],
    )
    model = get_peft_model(base, peft_cfg)
    opt = torch.optim.AdamW(model.parameters(), lr=args.lr, weight_decay=0.05)

    model.train()
    for _ in range(args.epochs):
        for row in rows:
            ref = row.get("truth") or row.get("reference")
            c_txt = render_minicheck_with_ref(row["prompt"], ref, row["chosen"])
            r_txt = render_minicheck_with_ref(row["prompt"], ref, row["rejected"])
            enc = tok([c_txt, r_txt], truncation=True, max_length=512, padding=True, return_tensors="pt")
            logits = model(**enc).logits
            rewards = logits[:, 1] - logits[:, 0]
            margin = rewards[0] - rewards[1]
            loss = -0.95 * F.logsigmoid(margin) - 0.05 * F.logsigmoid(-margin)
            opt.zero_grad()
            loss.backward()
            opt.step()

    out_dir = Path("runs/CODE_REVIEW/adapter")
    out_dir.mkdir(parents=True, exist_ok=True)
    model.save_pretrained(str(out_dir))
    print(json.dumps({"trained": True, "adapter_dir": str(out_dir), "gate": gate}, indent=2))


if __name__ == "__main__":
    main()
