# JALNETRA — AI-Powered Urban Water Crisis Prediction System

JALNETRA is a modular urban water risk analytics and prediction platform focused initially on **Chennai, Tamil Nadu, India**, using **Greater Chennai Corporation (GCC)** administrative geography (`City -> Zone -> Ward -> Monitoring Station`) as its reference hierarchy while remaining extensible to other cities.

## Core Risk Modules

1. **Groundwater Depletion** — Analyzes borewell/piezometer depth (`m bgl`), tracks depletion trends, and estimates future groundwater conditions.
2. **Water Scarcity** — Analyzes urban water availability, compares supply vs. demand (`MLD`), and identifies shortage-prone areas.
3. **Urban Flood Susceptibility** — Identifies flood-prone areas using rainfall, elevation, slope, and drainage indicators. *(Susceptibility mapping only — NOT real-time flood forecasting.)*
4. **Water Contamination** — Analyzes water-quality indicators (`pH`, `TDS`, `turbidity`, `dissolved oxygen`, `nitrate`, `fecal coliform`) and classifies contamination risk only where supported by validated evidence.

## Initial Study Area Configuration

- **Default City**: `Chennai`
- **Region / Country**: `Tamil Nadu, India`
- **Reference Geography**: Greater Chennai Corporation (GCC) zones and wards, plus groundwater/surface/quality monitoring stations
- **GeoJSON CRS**: `EPSG:4326` (WGS 84) for API exchange; local projected CRS configured per study city after dataset verification (do not assume or hardcode a single projected CRS globally)
- **Data Provenance Policy**: Every dataset must record its source, date, spatial resolution, and licence. Station-level or district-level datasets must never be misrepresented as complete ward-level coverage.

## Repository Structure

```text
Jalentra/
├── AGENTS.md                 # Mandatory development, scientific integrity & Git rules
├── README.md                 # Project overview & setup prerequisites
├── .gitignore                # Excludes secrets, .env, venvs, node_modules, model binaries
├── .env.example              # Environment variable template (no real secrets)
├── docs/                     # Phase 1 architecture, database schema, and API specifications
├── ml_integration/           # Member 1 <-> Member 2 ML contracts, adapters, and artifact staging
├── gis_data/                 # Raw/processed spatial datasets and GeoPandas/Shapely scripts
├── frontend/                 # React.js + Vite + JavaScript frontend (Phase 2)
└── backend/                  # Django + DRF + GeoDjango backend (Phase 3)
```

## Project Phases

- **Phase 1: Foundation & Architecture** *(Complete)* — Git setup (`Samay`), `AGENTS.md`, system/DB/API/ML specifications, Chennai configuration, and directory scaffolding.
- **Phase 2: Frontend Development** *(Pending)* — React + Vite (JSX), Tailwind CSS, React Router, Recharts, React Leaflet with explicitly tagged mock adapters.
- **Phase 3: Backend & Database** *(Pending)* — Django + DRF + PostgreSQL/PostGIS models, location-first endpoints, validation, and automated tests.
- **Phase 4: GIS Integration** *(Pending)* — Verified GCC ward/zone boundaries and GeoJSON/PostGIS spatial queries.
- **Phase 5: ML Integration** *(Pending)* — Connecting Member 1's trained models behind the four separate inference contracts.
- **Phase 6: Testing, Optimization & Deployment** *(Pending)*

## Setup Prerequisites (Before Phase 2 / Phase 3)

1. **Node.js & npm**: Verified locally (`Node v22.17.0`, `npm 11.1.0`) for Phase 2 frontend work.
2. **Python 3.11 or 3.12 (Action Required)**: Currently `python` on `PATH` points only to the inaccessible Windows Store alias (`Microsoft\WindowsApps\python.exe`) and `py` is not installed. Install an official Python 3.11/3.12 distribution and add it to `PATH` before Phase 3.
3. **PostgreSQL + PostGIS & GDAL/GEOS/PROJ**: Do not install complex GeoDjango/GDAL dependencies until Python installation and OS wheel compatibility are verified in Phase 3.

## Git Workflow

All work is committed and pushed exclusively to the `Samay` branch (`origin/Samay`). Never push directly to `main` or `master`.
