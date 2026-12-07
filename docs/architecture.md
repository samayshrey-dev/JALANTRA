# JALNETRA — System & Software Architecture (Phase 1)

## 1. System Overview

**JALNETRA (AI-Powered Urban Water Crisis Prediction System)** is a decoupled full-stack geospatial and predictive analytics platform built for four urban water risk domains:

1. **Groundwater Depletion**: Historical depth analysis (`m bgl`), depletion trend identification, and horizon estimation.
2. **Water Scarcity**: Urban water availability, supply-vs-demand balance (`MLD`), and shortage risk identification.
3. **Urban Flood Susceptibility**: Static and hydro-meteorological terrain susceptibility mapping using elevation, slope, drainage, imperviousness, and rainfall. *(Susceptibility mapping only — NOT real-time flood forecasting.)*
4. **Water Contamination**: Water-quality indicator analysis (`pH`, `TDS`, `turbidity`, `DO`, `nitrate`, `fecal coliform`) and evidence-backed risk classification. *(Never claim water is safe or unsafe without validated lab/sensor evidence.)*

---

## 2. Geographical Scope & Spatial Honesty (Chennai Default)

- **Confirmed Initial Study Area**: **Chennai, Tamil Nadu, India**
- **Reference Administrative Geography**: **Greater Chennai Corporation (GCC)** hierarchy (`City -> Zone -> Ward`), complemented by hydrological/quality **Monitoring Stations** and district-level references where applicable.
- **Multi-City Extensibility**: `Location` records carry `city`, `state`, and `country` attributes plus a hierarchical `parent` reference so additional Indian or global cities can be onboarded without schema changes.
- **Strict Spatial Integrity Rules**:
  - **No fabricated geometry**: Do not hardcode geographical coordinates or invent ward polygons in code or documentation. Boundaries must originate from verified GCC / public GIS datasets stored with provenance metadata.
  - **GeoJSON Exchange CRS**: All GeoJSON payloads exchanged between PostGIS, Django, and React Leaflet use **EPSG:4326 (WGS 84)**.
  - **Local Projected CRS**: Do not hardcode a single projected CRS globally. Configure the local metric CRS per study city (`DEFAULT_LOCAL_PROJECTED_CRS` in environment/city config) only after inspecting the actual Chennai GIS datasets before Phase 4 spatial calculations.
  - **Resolution Honesty across Modules**: Do not assume all four modules have complete ward-level coverage, and never present station-level or district-level model outputs as true ward-level predictions. Every dataset, model, and API response declares its `spatial_resolution` (`ward`, `zone`, `district`, `station`, or `grid`).

---

## 3. High-Level Architecture

```text
┌──────────────────────────────┐        HTTPS / JSON + GeoJSON (EPSG:4326)        ┌────────────────────────────────┐
│   Frontend (React + Vite)    │ ◄──────────────────────────────────────────────► │  Backend (Django + DRF + GIS)  │
│  JavaScript (JSX), Tailwind  │            Versioned REST: /api/v1/...           │  9 Modular Apps + PostGIS      │
│  React Router, Recharts      │                                                  │  Location-First Feature Lookup │
│  React Leaflet               │                                                  └───────────────┬────────────────┘
└──────────────────────────────┘                                                                  │
                                                                                                  ▼
                                                                                  ┌────────────────────────────────┐
                                                                                  │   ML Engine & Contracts        │
                                                                                  │   4 Separate Predictors        │
                                                                                  │   ModelRegistry / MockStub     │
                                                                                  └────────────────────────────────┘
```

---

## 4. Folder Structure

```text
Jalentra/
├── AGENTS.md                        # Engineering, scientific integrity & Git rules
├── README.md                        # Overview & setup prerequisites
├── .gitignore                       # Excludes secrets, .env, venv, node_modules, artifacts
├── .env.example                     # Reference template (Chennai defaults, no secrets)
├── docs/
│   ├── architecture.md              # System, frontend, backend, GIS, and roadmap design
│   ├── database_schema.md           # PostGIS schema, provenance, and indexing spec
│   └── api_architecture.md          # Versioned REST API contracts
├── ml_integration/
│   ├── README.md                    # Member 1 <-> Member 2 integration protocol
│   ├── contracts/                   # JSON schemas for the 4 predictors & responses
│   ├── adapters/                    # Inference wrapper interfaces (Phase 5)
│   └── artifacts/                   # Local .gitignored model binaries
├── gis_data/
│   ├── raw/                         # Raw external datasets (gitignored binaries)
│   ├── processed/                   # Validated EPSG:4326 GeoJSON + provenance manifests
│   └── scripts/                     # GeoPandas/Shapely normalization scripts (Phase 4)
├── frontend/                        # React + Vite + JS application (Phase 2)
└── backend/                         # Django + DRF + GeoDjango project (Phase 3)
```

---

## 5. Backend Architecture (`backend/`)

Django + Django REST Framework + GeoDjango organized into nine focused apps:

1. **`users`**: Custom `User` model (`admin`, `analyst`, `viewer`), JWT authentication, profile management.
2. **`locations`**: Hierarchical spatial entities (`city`, `zone`, `ward`, `station`, `district`) supporting Chennai GCC geography and future cities; GeoJSON serialization (`EPSG:4326`).
3. **`groundwater`**: Borewell/piezometer depth measurements (`GroundwaterData`), seasonal depletion trend queries, and location-driven groundwater prediction orchestration.
4. **`scarcity`**: Supply-vs-demand (`EnvironmentalData`) retrieval, deficit metrics, and scarcity prediction orchestration.
5. **`flooding`**: Elevation, slope, drainage, imperviousness, and rainfall indicators; flood susceptibility mapping orchestration.
6. **`contamination`**: Water-quality observations (`WaterQualityData`) with `lab_verified` evidence tracking and contamination risk orchestration.
7. **`alerts`**: Rule/prediction-triggered alerts with `active -> acknowledged -> resolved` audit trail.
8. **`analytics`**: Dashboard aggregations, unified risk-map GeoJSON overlays (respecting per-module resolution limits), cross-module trends, and report exports.
9. **`ml_engine`**: `ModelRegistry`, `ModelVersion` & `Prediction` persistence, strict input/output schema validation, and isolated `MockInferenceAdapter` fallback when `ALLOW_MOCK_ML=true`.

---

## 6. Frontend Architecture (`frontend/`)

React.js (JavaScript/JSX only, no TypeScript) + Vite + Tailwind CSS + React Router + Recharts + React Leaflet.

### Planned Pages (8)
1. **Dashboard (`/`)**: Chennai (or selected city) overview KPIs, active alerts, module coverage summary, and recent predictions.
2. **Risk Map (`/map`)**: React Leaflet ward/zone/station GeoJSON map with toggleable module overlays, explicit resolution indicators (ward vs. zone vs. station), and domain disclaimers.
3. **Groundwater Analytics (`/groundwater`)**: Historical depth trends, depletion rates, and location-based prediction panel.
4. **Water Scarcity Analytics (`/scarcity`)**: Supply vs. demand charts (`MLD`), deficit zones, and scarcity estimation panel.
5. **Flood Analytics (`/flooding`)**: Terrain/rainfall susceptibility indicators and vulnerable zone ranking *(explicitly labeled as susceptibility mapping, not real-time forecasting)*.
6. **Water Quality Analytics (`/contamination`)**: Measured parameter cards against reference thresholds, `lab_verified` status badges, and evidence-backed risk assessment.
7. **Alerts (`/alerts`)**: Filterable severity/module/status feed with acknowledge/resolve actions.
8. **Reports (`/reports`)**: Historical vs. predicted summaries, dataset provenance audit view, and CSV/JSON export.

### State & Service Layer
- **Services (`src/services/`)**: Centralized `apiClient.js` targeting `VITE_API_BASE_URL` (`/api/v1`) with module-specific service modules.
- **State**: Lightweight React Context (`AuthContext`, `FilterContext` for city/zone/ward/date filters, `AlertContext`) plus custom fetch/prediction hooks.
- **UI Provenance**: Every view visibly distinguishes `Historical Measurement` vs. `ML Prediction` vs. `Mock/Sample Data` (`is_mock: true`).

---

## 7. Risk Classification Scale (Provisional)

All four modules normalize risk to a configurable **`0.00` to `1.00`** common scale:

| Score Range | Provisional Display Band | Notes |
| :--- | :--- | :--- |
| `0.00 – 0.29` | **Low** | Provisional UI grouping only |
| `0.30 – 0.49` | **Moderate** | Provisional UI grouping only |
| `0.50 – 0.74` | **High** | Provisional UI grouping only |
| `0.75 – 1.00` | **Critical** | Provisional UI grouping only |

> **Important**: These bands are **provisional display thresholds only**, not scientifically validated domain thresholds. Thresholds must be stored in configuration (environment/settings/model metadata) so each module can undergo independent scientific calibration later.

---

## 8. Phased Development Roadmap

| Phase | Scope & Deliverables | Dependencies / Prerequisites |
| :--- | :--- | :--- |
| **Phase 1: Foundation & Architecture** *(Complete)* | `Samay` Git setup, `AGENTS.md`, Chennai configuration, architecture/DB/API/ML docs, JSON schemas, empty directory tree. | User approval *(received with modifications)*. |
| **Phase 2: Frontend Development** | React + Vite (JSX) UI shell, 8 pages, Recharts + React Leaflet, mock data adapters clearly tagged `is_mock: true`, Vitest component/service tests. | Node `v22.17.0` + npm `11.1.0` *(verified)*. |
| **Phase 3: Backend & Database** | Python venv, Django + DRF + PostgreSQL/PostGIS, 9 Django apps, location-first endpoints, validation, automated pytest/DRF tests. | Install official Python 3.11/3.12 on `PATH`; PostgreSQL + PostGIS; verify Windows GDAL compatibility before installing GeoDjango libraries. |
| **Phase 4: GIS Integration** | Clean & verify real Chennai GCC zone/ward GeoJSON + station coordinates with full provenance; load into PostGIS; connect live Risk Map. | Verified public/GCC spatial datasets + Phase 3 PostGIS schema. |
| **Phase 5: ML Integration** | Connect Member 1's trained models behind the 4 `ml_engine` interfaces; register `ModelVersion`; disable mock fallback where live models exist. | Member 1's serialized artifacts + finalized feature specs. |
| **Phase 6: Testing, Optimization & Deployment** | End-to-end integration tests, spatial index tuning, security/env audit, deployment setup, final report & demo. | Phases 2–5 complete. |

---

## 9. Environment & Technical Risks

- **Python Setup Prerequisite**: Currently `python` on `PATH` points to `C:\Users\samay\AppData\Local\Microsoft\WindowsApps\python.exe` (Windows Store alias, inaccessible) and `py` is absent. Official Python 3.11 or 3.12 must be installed and verified before Phase 3 or installing GDAL/GeoDjango packages.
- **Spatial Resolution Gaps**: Some Chennai datasets may exist only at station, zone, or district level rather than all 200 GCC wards. Modeling and API responses must enforce `spatial_resolution` honesty.
- **GDAL/PostGIS on Windows**: Native C libraries (`GDAL`, `GEOS`, `PROJ`) require compatible wheel/binary versions matching the installed Python version.
- **OneDrive Sync Locking**: Keep `.venv/`, `node_modules/`, and heavy GIS/model binaries excluded from Git and clean during installs.
