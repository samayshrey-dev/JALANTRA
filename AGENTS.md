# AGENTS.md — JALNETRA Development Guidelines

## Project Overview

**JALNETRA — AI-Powered Urban Water Crisis Prediction System**

- **Initial Confirmed Study Area**: Chennai, Tamil Nadu, India (using Greater Chennai Corporation [GCC] administrative geography as the initial reference, while keeping the schema and GIS design extensible to other cities).

Four core urban water risk modules:
1. **Groundwater Depletion**: Analyze groundwater depth, identify depletion trends, and estimate future groundwater conditions.
2. **Water Scarcity**: Analyze water availability, compare supply vs. demand, and identify areas facing potential shortages.
3. **Urban Flood Susceptibility**: Identify flood-prone geographical areas using rainfall, elevation, and terrain/drainage factors, and visualize vulnerable locations. *(Susceptibility mapping is NOT real-time flood forecasting.)*
4. **Water Contamination**: Analyze water-quality measurements, identify potentially contaminated areas, and display indicators/risk classifications where supported by validated evidence. *(Never claim water is safe or unsafe without appropriate validated evidence.)*

## Mandatory Development Rules

1. **Use JavaScript, not TypeScript.** (React.js + Vite + JSX on the frontend.)
2. **Use modular React components.** Keep UI, hooks, services, and pages cleanly separated and reusable.
3. **Follow Django REST Framework conventions.** Use serializers, viewsets/APIViews, standardized error responses, pagination, and DRF permissions.
4. **Keep frontend and backend separate.** Maintain distinct `frontend/` and `backend/` applications communicating over versioned REST APIs (`/api/v1/...`).
5. **Use environment variables for secrets.** Never commit `.env` files, API keys, database credentials, or `SECRET_KEY` values. Provide `.env.example` templates instead.
6. **Never hardcode production prediction values.** Predictions must flow through the ML inference interface or explicitly labeled mock/stub adapters during pre-integration phases.
7. **Label all mock data clearly.** Any sample/placeholder data used prior to Member 1's ML models or real datasets must be explicitly tagged (e.g., `is_mock: true`, `data_source: "mock"`, UI badge). Keep real observations separate from synthetic or mock records.
8. **Validate API inputs.** Enforce schema, type, range, unit, and spatial/CRS validation in DRF serializers and ML inference contracts.
9. **Preserve existing working code.** Do not delete, overwrite, or refactor unrelated working files without explicit approval.
10. **Write tests for important functionality.** Cover models, serializers, API endpoints, spatial queries, ML contract wrappers, and key frontend components/flows.
11. **Follow clean coding practices.** Avoid duplicated logic, keep functions focused and readable, and document non-obvious design choices.
12. **Explain important architectural decisions.** Ask for approval before major architectural changes.
13. **Run relevant tests after implementation.** Verify changes locally before reporting completion.
14. **Never claim an untested feature is complete.** Report exact test/command scope and results honestly.

## Scientific, GIS & ML Integrity Rules

- **No unsupported confidence values**: Never hardcode or store unsupported `confidence_score` values. Return/store `null` unless the trained model produces a validated confidence estimate.
- **Provisional risk bands**: Normalized risk scores (`0.00–1.00`) use provisional display bands (`0.00–0.29` Low, `0.30–0.49` Moderate, `0.50–0.74` High, `0.75–1.00` Critical) for UI grouping only; never present them as scientifically calibrated thresholds without validation.
- **Spatial resolution honesty**: Never fabricate ward boundaries or coordinates, and never claim ward-level precision for a model or dataset whose actual inputs only support station-level, zone-level, or district-level analysis.
- **Dataset provenance**: Always record `source`, `date`, `spatial_resolution`, and `licence` for every ingested dataset.
- **CRS discipline**: Keep GeoJSON exchange in `EPSG:4326`; select and configure the local projected CRS per study city (`Chennai` projected CRS verified before Phase 4 spatial calculations).

## Git Workflow Rules

- Always work on and push exclusively to the `Samay` branch (`origin/Samay`).
- Never push directly to `main` or `master`.
- Never discard uncommitted work or rewrite shared history without explicit user approval.
