# JALNETRA — AI-Powered Urban Water Crisis Prediction & Decision-Support System

JALNETRA is a full-stack geospatial urban water analytics and decision-support platform anchored on **Chennai, Tamil Nadu, India**, using **Greater Chennai Corporation (GCC)** administrative geography (`City -> Zone -> Ward -> Monitoring Station`) with strict data provenance, spatial resolution honesty, and ML-contract isolation.

---

## Current Project Status (`Samay` Branch)

- **Phase 1 — Foundation & Architecture**: Complete (system design, schema, REST contracts, `AGENTS.md`, ML contracts).
- **Phase 2 — React + Vite Frontend**: Complete (deep-ocean UI, custom primitives, Recharts analytics, Leaflet spatial console).
- **Phase 3 — Dockerized Django + PostGIS Backend**: Complete (Python 3.12 container, PostGIS 3.4 / PostgreSQL 16, GeoDjango/GDAL 3.10, DRF apps).
- **Phase 4 (4A–4F) — Verified Chennai GIS Data, Live Analytics, Auth/RBAC & Production Readiness**: Complete
  - Verified Chennai GCC 2022 200 wards + 15 zones, 16 CGWB GWR blocks, 64 CGWB groundwater stations (`1,064` records), 6 CMWSSB reservoirs (`1,986` daily records), CFLOWS/GCC SWD flood layers + `272` 2015/2020 flood hotspots, `2,138` TN SW GW groundwater-quality & `169` CPCB surface-water samples, plus IMD rainfall (`3,287` district-daily records).
  - Full-stack JWT auth (short-lived access tokens, rotating single-use refresh tokens, logout blacklisting), 3-role RBAC (`viewer`, `analyst`, `admin`), immutable `AlertAuditLog`, automated `sync_observation_alerts` (BIS IS 10500:2012 exceedance screening), WhiteNoise + Gunicorn production config, `/api/v1/health/` & `/api/v1/ready/`, and sensitivity-filtered structured logging.
- **Phase 5 — Trained ML Models (Member 1 Dependency)**: Pending Member 1 trained artifacts (`ml_integration/artifacts/`). Existing prediction endpoints run strictly behind `ml_integration/contracts/` using clearly tagged `is_mock: true` (`mock-stub-v0`) adapters unless `ALLOW_MOCK_ML=false`.

---

## Core Risk Modules & Integrity Boundaries

1. **Groundwater Depletion (`/groundwater`)**: Multi-year (`1Y` / `5Y` / `10Y` / `All`) CGWB station depth series (`m bgl`), multi-station comparison, min/median/max statistics, and IMD district rainfall correlation overlay *(station-level resolution)*.
2. **Water Scarcity (`/scarcity`)**: CMWSSB 6-reservoir (`Poondi`, `Cholavaram`, `Red Hills`, `Chembarambakkam`, `Kannankottai-Thervoy Kandigai`, `Veeranam`) storage, capacity %, inflow/outflow, and city-level supply-demand comparison *(city/six-reservoir resolution only — no fabricated ward demand)*.
3. **Urban Flood Susceptibility (`/flooding`)**: Static susceptibility indicators (`GCC` SWD density, FABDEM elevation, CFLOWS hazard overlap, 2015/2020 hotspots) *(susceptibility mapping only — NOT real-time flood forecasting)*.
4. **Water Contamination (`/contamination`)**: TN SW GW (`2,138` records) and CPCB surface (`169` records) monitoring (`TDS`, `Nitrate`, `pH`, `Turbidity`, `DO`, `Fecal Coliform`) separated cleanly with completeness metrics *(never claims drinking-water potability without laboratory verification)*.

---

## Quickstart (Development Stack)

### 1. Start PostgreSQL/PostGIS & Django Backend (Docker Compose)

```powershell
# Copy environment templates first (never commit real .env files)
copy backend\.env.example backend\.env
copy frontend\.env.example frontend\.env

# Build and start PostgreSQL 16 + PostGIS 3.4 and Django 5.1 (Python 3.12 + GDAL)
docker compose up -d --build
```

Verify liveness and readiness:
- Health check: `http://localhost:8000/api/v1/health/`
- Readiness check (DB + PostGIS + GDAL + zero pending migrations): `http://localhost:8000/api/v1/ready/`

### 2. Start React + Vite Frontend (Local Node.js)

```powershell
npm --prefix frontend install
npm --prefix frontend run dev
```

Frontend serves on `http://localhost:5173/` and connects to `VITE_API_BASE_URL` (`http://localhost:8000/api/v1`).

### 3. Optional Alert Rule Sync & Admin Setup

```powershell
# Create an initial admin account (interactive prompt)
docker compose exec backend python manage.py createsuperuser --role admin

# Generate verified BIS IS 10500:2012 station screening alerts (idempotent)
docker compose exec -T backend python manage.py sync_observation_alerts
```

---

## Production Configuration Summary

Use the production Compose override (`docker-compose.prod.yml`) with a strong environment file (`DJANGO_DEBUG=false`):

```powershell
docker compose -f docker-compose.yml -f docker-compose.prod.yml --env-file backend/.env up -d --build
```

Production hardening details, TLS/cookie overrides, **JWT `localStorage` XSS trade-offs**, Docker troubleshooting, and **PostgreSQL/PostGIS backup & restore commands** are documented in [docs/deployment_and_operations.md](./docs/deployment_and_operations.md).

---

## Testing & Verification Commands

```powershell
# Backend Django system checks & full pytest suite (inside PostGIS/GDAL container)
docker compose exec -T backend python manage.py check
docker compose exec -T backend pytest -v

# Frontend Vitest suite & production Vite build
npm --prefix frontend test -- --run
npm --prefix frontend run build

# Docker Compose syntax validation
docker compose config
```

---

## Documentation Index

- **Deployment, Security, Backups & Troubleshooting**: [docs/deployment_and_operations.md](./docs/deployment_and_operations.md)
- **REST API Contracts (`/api/v1/`)**: [docs/api_architecture.md](./docs/api_architecture.md)
- **System Architecture**: [docs/architecture.md](./docs/architecture.md)
- **Database Schema & Provenance**: [docs/database_schema.md](./docs/database_schema.md)
- **Verified Chennai Data Inventory & CRS Policy**: [docs/data_sources.md](./docs/data_sources.md)
- **ML Integration Handoff (Member 1 ↔ Member 2)**: [ml_integration/README.md](./ml_integration/README.md)

## Git Workflow

Commit and push strictly to **`origin/Samay`**. Never push directly to `main` or `master`, and never commit `.env`, raw GIS downloads (`gis_data/raw/`), or model weights (`ml_integration/artifacts/`).
