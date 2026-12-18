# Mission 18 — Telegraph Engine & MCP Science & Engineering Benchmark (`epoch_id: 215`)

## 1. Live Telegraph Network Request & Escrow Receipt
- **Authenticated Anjoman EVM Account**: `0x439c3e5c62eEc7F98c485194Ea080F6b21c1C602`
- **Network / Epoch**: Telegraph Testnet (`chain_id: 11155111`, `epoch_id: 215`, `rail: escrow`)
- **Timestamp**: `2026-12-18T03:34:20.374Z`
- **Intent**: `RESEARCH_SYNTHESIS_GENERAL`
- **Question**: `What is the experimental cycle life and capacity retention of layered oxide vs Prussian white sodium-ion battery cathodes reported since 2023?`
- **Routed Top Miner**: `scholarwire-research-synthesis` (`miner_id: 5390`, `served_rank: 1`, `cost_usd: 0.01`, `amount_uusdc: 10000`, `duration_ms: 24831`)
- **`receipt_hash`**: `0x3ca16b532f29b2a7fde85dde2e4e93bd904f0c111c69992e5ef6073b06f040a4`
- **`signal_hash`**: `0x57a86c27aea2a69e76c2500061aa9ca3f413cc8896f8151df8c3ff03e46e8126`

## 2. Reproducible Network Quality Gap Identified
1. **Temporal Constraint Leakage (`since 2023` violated)**: Source `[4]` returned `Song et al. 2020` (`10.1021/acsenergylett.0c00700`), violating the explicit `reported since 2023` constraint.
2. **Truncated Raw Abstract Concatenation & High Latency (`24.83s`)**: `brief` was truncated to `"Source [1] Samanta et al."` (25 characters) and `answer` concatenated raw truncated abstracts (`simultane…`, `pre-treatme…`) without normalizing half-cell vs full-cell test conditions or C-rates.

## 3. How Mission 18 V2 Miners & Evaluation Contributions Close This Gap
- **Live HTTPS Deployment (`HTTP 200` + Anjoman `/registrations/validate` `valid: true`)**: `https://telegraph-v2-miners-trackb.hoaicoder0503.workers.dev`
- **`devtino-sci-literature`**: Enforces strict `year_from` temporal bounds, excludes retracted works and `.s001` supplement DOIs, and synthesizes structured experimental conditions in `<600 ms`.
- **`devtino-sensor-metrology`, `devtino-chem-materials`, `devtino-eng-compute`**: Provide deterministic IEC 60751 / DS18B20 POR `+85.0 degC` telemetry verification, ASM/ASTM temper-aware material properties, and chronological ML split-leakage / SI unit verification.
- **Live Admitted Evaluation Pool Material (`20/20` Mission 18 rows admitted, `40/40` total across Missions 17 & 18)**: `https://devnode.telegraphprotocol.com/api/evalpool/submissions/mine?submitter=0x439c3e5c62eEc7F98c485194Ea080F6b21c1C602&limit=500`
- **Live `CODE_REVIEW` `lora-v2` Runnable F32-Bit Batch Executor**: `https://telegraph-v2-miners-trackb.hoaicoder0503.workers.dev/runnable/code-review`
