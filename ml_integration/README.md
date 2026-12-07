# JALNETRA — ML Integration Contract & Handoff Guide

This directory defines the formal boundary between **Member 1** (data collection, preprocessing, model training, evaluation) and **Member 2** (Django backend, PostGIS, REST APIs, and React frontend).

## 1. Study Area & Resolution Rules (Chennai Reference)

- **Default Study City**: **Chennai, Tamil Nadu, India** (Greater Chennai Corporation reference geography, extensible to other cities).
- **Spatial Granularity Honesty**:
  - Do **not** assume all four models operate at GCC ward-level resolution.
  - Each model must declare its `supported_resolution` (`station`, `ward`, `zone`, `district`, or `grid`) matching the actual granularity of its training data.
  - Never interpolate or label station-level or district-level results as ward-level measurements without validated spatial methodology.
- **Dataset Provenance**: Every training/evaluation dataset must document `source`, `date`, `spatial_resolution`, and `licence`, keeping real observations strictly separated from synthetic or mock records.

---

## 2. Four Separate Inference Interfaces

Django (`backend/apps/ml_engine/`) communicates with Member 1's models strictly through four independent functions:

```python
predict_groundwater(input_data: dict) -> dict
predict_scarcity(input_data: dict) -> dict
predict_flood(input_data: dict) -> dict
predict_contamination(input_data: dict) -> dict
```

Each predictor has its own JSON feature contract under `ml_integration/contracts/`:
- [`groundwater.schema.json`](./contracts/groundwater.schema.json)
- [`scarcity.schema.json`](./contracts/scarcity.schema.json)
- [`flooding.schema.json`](./contracts/flooding.schema.json)
- [`contamination.schema.json`](./contracts/contamination.schema.json)
- Common standardized output contract: [`prediction_response.schema.json`](./contracts/prediction_response.schema.json)

---

## 3. Output, Risk Band & Confidence Rules

1. **Common Risk Score (`0.00–1.00`)**:
   - Models return a normalized `risk_score` in `[0.0, 1.0]`.
   - Provisional display bands:
     - `0.00–0.29`: `low`
     - `0.30–0.49`: `moderate`
     - `0.50–0.74`: `high`
     - `0.75–1.00`: `critical`
   - These are **provisional UI display thresholds only** and are configurable so each module can be scientifically calibrated independently.
2. **No Hardcoded or Unsupported Confidence**:
   - **Never hardcode `confidence_score`.**
   - Return `confidence_score: null` unless the trained model produces a validated confidence/uncertainty estimate (e.g., calibrated class probability or prediction interval reliability).
3. **Mock Mode Transparency**:
   - Until Member 1 provides trained artifacts in `ml_integration/artifacts/`, development mock adapters must set `"is_mock": true` and `"model_version": "mock-stub-v0"` and never fabricate real predictions in production (`ALLOW_MOCK_ML=false` in production).
4. **Domain Guardrails**:
   - `predict_flood` represents **urban flood susceptibility mapping**, NOT real-time flood forecasting.
   - `predict_contamination` classifies indicator risk only and must not declare water "safe" or "unsafe" without validated lab/sensor evidence.

---

## 4. Handoff Checklist for Member 1 (Phase 5)

When delivering a trained model for a module, provide:
1. Serialized model artifact (`.joblib` / `.pkl` / `.keras`, placed locally in `ml_integration/artifacts/` — gitignored).
2. Exact feature list, order, units, and preprocessing pipeline (e.g., bundled inside a scikit-learn `Pipeline`).
3. `supported_resolution` (`station` | `ward` | `zone` | `district` | `grid`) and `supports_confidence` (`true` | `false`).
4. Evaluation metrics summary (e.g., RMSE, MAE, F1, ROC-AUC) and training dataset provenance (`source`, `date`, `resolution`, `licence`) to register in `ModelVersion`.
