# Mission 18 — Science & Engineering Evaluation Pool Methodology (`evalpool-quality-v2`)

## 1. Zero-Leakage Public Policy
Per Telegraph Season II Part 2 Mission 18 rules, private Evaluation Pool rows submitted to validator endpoints are **never** committed to public repositories or pasted into GitHub comments. Only deterministic provenance rules, schema invariants, and non-submitted schema validation tests are published here.

## 2. Targeted Canonical Intents & Defect Coverage

| Canonical Intent | Mission 18 Outcome | Authoritative Ground-Truth Provenance | Adversarial / Negative Defect Modes Tested |
|---|---|---|---|
| `CODE_REVIEW_GENERAL` | Outcomes 03 & 06 | NIST SI dimensional rules, IEEE-754 numerical analysis, scikit-learn chronological pipeline rules | W-vs-kW `10^6x` scaling inversion, pre-split `StandardScaler.fit_transform`, `shuffle=True` forecast leakage, Celsius-vs-Kelvin ideal-gas defect, PT100 25 mA self-heating |
| `REGRESSION_VERIFY_GENERAL` | Outcome 06 | Fixed chronological 70/30 OLS vs Ridge (`lambda=4.0`) analytic solutions | Temporal leakage, negative out-of-sample `R^2`, MAE vs RMSE unit mismatch, nameplate W/kW load tariff errors |
| `SENSOR_TELEMETRY_VERIFY_GENERAL` | Outcome 04 | IEC 60751 RTD tolerances, Analog Devices DS18B20 Rev 6 specification, ISO GUM (`k=2`) uncertainty | Missing sampling intervals (`delta > 1.5x` cadence), `+85.0 degC` (`0x0550`) POR sentinel, `-999` ADC fault sentinel, Fahrenheit-vs-Celsius scale mismatch, stuck flatline runs (`>=5`) |
| `RESEARCH_SYNTHESIS_GENERAL` | Outcomes 01 & 02 | OpenAlex non-retracted peer-reviewed works + Crossref DOI registry | Pre-cutoff publication dates violating `since 2023`, `.s001` supporting-information DOI fragments, retracted papers, missing C-rate / temperature conditions |

## 3. Quality Gate Invariants
1. **100% Reference Grounding**: Every preference pair carries a concise, verifiable `truth` reference grounded in SI dimensional analysis, published public standards formulas (IEC 60751, ASTM B928/B265/A240, ASM Vol. 2), or DOI-indexed experimental studies.
2. **No Length or Copy Shortcuts**: `chosen` and `rejected` responses are length-balanced (`0.45 <= P(|chosen| > |rejected|) <= 0.55`), `chosen != truth` on 100% of rows, and `rejected` responses represent plausible domain misconceptions (e.g., praising clean type hints while missing a `1000x` W/kW unit error, or demanding Kelvin conversion on a temperature *difference* `dT`).
3. **EIP-191 Submitter Binding**: Signed and submitted under dedicated Track B EVM account `0x439c3e5c62eEc7F98c485194Ea080F6b21c1C602`.
