# Telegraph Protocol Season II · Part 2 — Mission 18 (Science & Engineering)

Complete V2 Miner Suite, Closed-World V2 YAML Schema Validator, **`CODE_REVIEW` (`abi: lora-v2`) Evaluator Adapter**, and Evaluation Pool Methodology for **Mission 18 — Science & Engineering**.

## 1. Four Mission 18 V2 Miners (12 Canonical Intents, 10 Endpoints)

All four miner slugs were verified unused on Telegraph devnode prior to authoring, and every YAML descriptor under `yamls/` declares explicit V2 `intent_mapping` paths and passes strict closed-world schema validation against the 136 canonical Telegraph V2 intents (`catalog/canonical-intents.json`).

| Miner Slug | Endpoints | Canonical Intents Served | Engineering & Metrology Capabilities |
|---|---|---|---|
| `devtino-sci-literature` | `/papers`, `/synthesis`, `/fact-check` | `ACADEMIC_SEARCH_GENERAL`, `RESEARCH_SYNTHESIS_GENERAL`, `RESEARCH_QUERY_GENERAL`, `FACT_CHECK_GENERAL` | OpenAlex inverted-index abstract reconstruction + Crossref DOI verification, strict `year_from`/`year_to` temporal filtering, retraction exclusion, and `.s001` supplement fragment filtering (resolving Mission 18 Outcome 01 temporal/supplement defects). |
| `devtino-chem-materials` | `/materials` | `CONTENT_EXTRACTION_GENERAL`, `QUESTION_ANSWERING_GENERAL` | SI alloy/temper datasheet comparison (`AA6061-T6` vs annealed `AA6061-O` 5x yield trap, `AA5083-H116` >65 degC ASTM B928 sensitization limit, `AA7075-T6`, `AA2024-T3`, `Ti-6Al-4V`, `AISI 316L`) and temperature sensor compatibility matrix (`TMP117`, IEC 60751 `PT100 Class A`, `DS18B20`, `SHT45`). |
| `devtino-sensor-metrology` | `/telemetry`, `/forecast` | `SENSOR_TELEMETRY_VERIFY_GENERAL`, `WEATHER_FORECAST_GENERAL` | Missing-interval detection (`delta > 1.5x` cadence), `DS18B20` `+85.0 degC` (`0x0550`) POR sentinel & `-999` ADC fault detection, Fahrenheit-vs-Celsius scale mismatch detection, flatline detection, ISO GUM (`k=2`) expanded measurement uncertainty, and Open-Meteo 24-72h forecasts. |
| `devtino-eng-compute` | `/regression`, `/code-review`, `/patch-verify`, `/task-quality` | `REGRESSION_VERIFY_GENERAL`, `CODE_REVIEW_GENERAL`, `CODE_PATCH_VERIFY_GENERAL`, `TASK_EXECUTION_QUALITY_GENERAL` | Fixed chronological 70/30 OLS vs Ridge (`lambda=4.0`) evaluation, pre-split `StandardScaler` & `shuffle=True` forecast leakage detection, workshop W-vs-kW dimensional load cost calculator, technical code review, and unified-diff verification. |

## 2. Track 2 Evaluator Adapter — `CODE_REVIEW` (`abi: lora-v2`)

Targets the **`CODE_REVIEW`** (`class: judgment`, child `CODE_REVIEW_GENERAL`) Mission 18 family, which currently has **zero active champion** on Telegraph devnode and 1,100+ eligible Evaluation Pool rows.

- **Foundation Identity (`foundation_hash`):** `ec915083f2861de46875bfafee1a9c93070d81d71a91cb22689a4adb4705b726` (`minicheck-deberta-v3-large`, `full-ft-ref-v4-seed1`, 512 tokens)
- **Tokenizer SHA-256 (`tokenizer_hash`):** `8bfb874b90f3b3ea9481289bf351eef77462f0935f526ea107f53789708cc5d4`
- **Classification Head Provenance:** Initialized directly from official released `head.safetensors` (`sha256: 23ce7d5588acea643b4bb7f2f2aae0dd5821b1f219ceb4807793d931728c9aff`)
- **LoRA Configuration:** `rank=8`, `alpha=16.0`, `target_modules=["attn.query", "attn.value"]`, `98` contiguous `F32` tensors (`3,163,112` bytes)
- **Stage-1 Validated Artifact:** `evaluator-adapter/artifacts/CODE_REVIEW_lora_v2.safetensors`
- **SHA-256:** `f9b58d5c1a97bca25afdc7fac13921ff484bea42cdbb7d79f884eef31c7de375`
- **Ethereum Keccak-256 (`wasmHash`):** `0xf8ae9e1453cad2d80ad08a990377c0949183650265151e400d9a54fe080da086`

## 3. Reproducible Verification

Requires Node.js 20+ (and Python 3.10+ for optional PEFT training gate verification):

```bash
npm install
npm run validate:yamls
npm run build:adapter
npm test
python evaluator-adapter/train_code_review_lora_v2.py --check-only
```

To render deployment-ready V2 YAMLs with your live Cloudflare Worker or HTTPS reverse-proxy origin and compute LF-normalized `yamlHash` digests for `registerMiner`:

```bash
node scripts/render-yamls.mjs --base-url <YOUR_DEPLOYED_HTTPS_ORIGIN>
```

## 4. Safety & Engineering Notice

MIT License. All literature syntheses, alloy/sensor datasheet matrices, telemetry uncertainties, and numerical calculations are technical decision-support outputs sourced from public scholarly registries and standards summaries; safety-critical structural, electrical, or clinical engineering decisions require review by a licensed engineer against lot-certified manufacturer documentation.
