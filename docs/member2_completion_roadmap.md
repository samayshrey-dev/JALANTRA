# JALNETRA — Member 2 Full-Stack Completion Audit & Roadmap

**Audit Scope:** Phases 1–4 Baseline (Independent Member 2 Full-Stack Completion without Member 1 ML Models)  
**Study Area:** Chennai, Tamil Nadu, India (`EPSG:4326` GeoJSON exchange · `EPSG:32644` local projected metric processing)  
**Audit Date:** 2026-12-08  
**Branch:** `Samay`

---

## Executive Summary

Phases 1–4 established a strong foundation: a clean React + Vite + Tailwind CSS UI, a Dockerized Django 5.1 / DRF / PostGIS 3.4 / GDAL 3.10 backend, validated `ml_integration/contracts/` JSON Schemas (`confidence_score: null` enforced), and verified Chennai GIS & environmental data ingested across five reproducible pipelines (`330` real `Location` entities, `1,334` CGWB groundwater observations, `1,163` IMD/TN rainfall rows, `6` CMWSSB reservoirs, `215` zone/ward static flood terrain/drainage records, and `2,307` TN SW GW / CPCB water-quality samples).

However, **four systemic blockers** prevent the current platform from operating as a true real-data full-stack system today:

1. **Frontend API Bypass (`Critical`)**: `frontend/src/services/apiClient.js` defaults `VITE_USE_MOCK_FALLBACK` to `'true'` (`frontend/.env` does not exist), and `requestWithMockFallback()` short-circuits directly into `mockDataService` before calling Django. Only `mapService.js` queries the live backend today. Every domain page still displays Phase 2 mock payloads and hardcoded `is_mock: true` / `(Mock)` labels.
2. **Unsupported Heuristic Risk Scores in Historical Endpoints (`Critical`)**: Five backend observation views compute ad-hoc linear scores (`d / 18.0`, `(gap / dem) * 2.2`, `0.55 * (1 - drain) + ...`, `tds / 2000 * 0.35 + ...`) outside `ml_engine`. Per project scientific integrity rules, historical analytics must expose verified **descriptive statistics and observed indicators**—not unvalidated `risk_score` estimates.
3. **N+1 Queries, Unpaginated Endpoints & Unsimplified Polygons (`High`)**: Views inherit `APIView` instead of `GenericAPIView`, bypassing DRF's `PAGE_SIZE = 50`; `RiskMapGeoJSONView` executes per-location N+1 queries (400+ queries across 200 wards); `LocationListView` returns all 330+ locations unpaginated; ward MultiPolygons (`2.17 MB`) are returned unsimplified.
4. **Incomplete Auth UI, Alerts Rules, Historical Provenance & Production Hardening (`High`)**: JWT backend endpoints (`login/`, `refresh/`, `me/`) have zero frontend integration; `ContaminationPage.jsx` crashes on empty sample arrays; `ScarcityPage.jsx` never renders `data.reservoirs` (6 lakes) or `data.resolution_notice`; `AlertListView` mixes mock rows into production queries without `is_mock=False` filtering or deterministic rule generation; `backend/Dockerfile` runs Django's dev server (`runserver`).

---

## Part 1 — 15-Goal Audit Matrix

| # | Goal | Status | Priority | Key Gaps Found |
|---|---|---|---|---|
| **1** | Real-data integration across every frontend page | Partial (Map only) | **Critical** | `requestWithMockFallback` short-circuits all services except `mapService.js`; hardcoded `(Mock)` badges/copy across `AppShell.jsx`, `DashboardPage.jsx`, `FloodingPage.jsx`, `ContaminationPage.jsx`, `AlertsPage.jsx`, `ReportsPage.jsx`. |
| **2** | Historical analytics & descriptive insights for all 4 modules | Partial | **Critical** | Inline ad-hoc `risk_score` formulas inside `DashboardAnalyticsView`, `RiskMapGeoJSONView`, `GroundwaterMeasurementsView`, `ScarcityAssessmentsView`, `FloodFactorsView`, `ContaminationMeasurementsView` must be replaced with descriptive observed statistics (counts, percentiles, min/max/median, YoY deltas, threshold exceedance counts). |
| **3** | Groundwater station trends and comparisons | Partial | **High** | `GroundwaterMeasurementsView` truncates to `[-24:]` without date/range aggregation (`5y`, `10y`, `all`), lacks rainfall pairing for non-station IMD district / TN telemetry rows, has N+1 per-station queries, and UI misses GWR block (`16` blocks) / station multi-compare & date filter. |
| **4** | City-level reservoir supply and demand analytics | Partial | **Critical** | Backend `ScarcityAssessmentsView` parses `data.reservoirs` (`6` lakes) & `resolution_notice`, but `ScarcityPage.jsx` renders neither—still labeling its table `Zone Supply–Demand Breakdown (Mock)`. `DashboardPage.jsx` also labels scarcity `res: zone` instead of `res: city`. |
| **5** | Static flood susceptibility analysis | Partial | **High** | `FloodingPage.jsx` omits `resolution=zone\|ward` switcher, sends zero `location_id` filter, tries to plot `rainfall_mm`/`impervious_surface_pct` (which are `null` in real PostGIS ward/zone rows), and lacks CFLOWS hazard share & 2015/2020 hotspot summary per ward/zone. |
| **6** | Station-level water-quality analytics | Partial | **High** | Real DB holds `2,138` TN SW GW groundwater samples + `169` CPCB river samples (many `null` optional fields); `ContaminationPage.jsx` crashes (`TypeError`) if `samples` is empty, lacks dataset/source filter (`TN SW GW` vs `CPCB`), parameter selector, BIS exceedance flags, and pagination. |
| **7** | Functional dashboard and risk-map filters | Partial | **High** | `FilterContext.jsx` holds unused `dateRange` state (`'6m'`) wired to nothing; `DashboardPage.jsx` ignores global location/date filters; `LocationSelector` only filters by `supported_modules`, making 330+ locations hard to browse without type/parent zone search; `RiskMapGeoJSONView` has no zone->ward cascade or CFLOWS/GWR-block layer support. |
| **8** | Complete authentication and role-based permissions | Partial | **High** | Backend JWT (`apps/users/`) & `AnalystOrDemoWritePermission` exist, but frontend has no Login view/modal, no JWT token/refresh interceptor in `apiClient.js`, no AuthContext, hardcoded `'Samay' / 'Member 2 · Analyst'` in `PreferencesContext.jsx`, and `ALLOW_DEMO_PUBLIC_WRITES=true` default. |
| **9** | Alerts and notification workflows | Partial | **Medium** | `AlertListView` does not default-isolate `is_mock=False`; no deterministic real-data threshold screening command (e.g., flag groundwater depth/TDS exceedances clearly as `observation_threshold`); `TopHeader.jsx` ignores `prefs.notifySeverity`; optimistic UI updates on `AlertContext.jsx` lack rollback/sync on PATCH failure. |
| **10** | Reports and data exports | Partial | **Medium** | `/analytics/trends/` and `/analytics/reports/export/` only query `Prediction` rows (empty for real data); `ReportsPage.jsx` performs client-side Blob export ignoring backend streaming endpoint, defaults dates to `2026-07-01..2026-12-31`, and shows only `.first()` provenance instead of full `DatasetSource` ledger. |
| **11** | Frontend loading, empty, error and offline states | Partial | **High** | `ContaminationPage.jsx` crashes on empty `samples`; domain pages lack `<EmptyState />` on filtered empty responses; no offline/API health indicator (`is_mock` banner vs backend down vs fallback active); `useAsyncData` lacks `AbortController` race-condition protection on fast filter switches. |
| **12** | API validation, pagination and performance | Partial | **High** | All list views inherit `APIView`, ignoring `PAGE_SIZE = 50`; `ContaminationMeasurementsView` slices `[:80]`; `ReportsExportView` caps `[:200]`; `LocationListView` returns all 330+ items unpaginated; missing strict UUID/date/enum query param validation in `groundwater`, `scarcity`, `flooding`, `contamination`, `analytics`. |
| **13** | GIS query and database optimisation | Partial | **High** | `RiskMapGeoJSONView` runs N+1 queries inside `for loc in qs:`; sends unsimplified MultiPolygons (`2.17 MB` wards) on every request; lacks `is_mock` composite DB indexes on measurement tables; `hotspots` & `rivers` read files from `/gis_data/processed/` per request without caching/PostGIS storage. |
| **14** | Responsive design and usability | Mostly Implemented | **Medium** | Clean mobile drawer + grids already implemented; remaining UX polish gaps include wide tables on mobile (`overflow-x-auto`), map height/control overlap on `<375px`, accessible keyboard focus states across map toggles, and chart empty/null-series fallbacks (`connectNulls` for CPCB sparse series). |
| **15** | Deployment readiness | Partial | **Medium** | `backend/Dockerfile` uses `runserver` (`DEBUG=True` default); lacks `gunicorn` + `whitenoise`; `entrypoint.sh` unconditionally seeds mock data on boot; no multi-stage frontend Nginx Dockerfile or production compose profile; missing `DRF` throttling and strict production security header checks. |

---

## Part 2 — Detailed Component-by-Component Audit

### 1. Real-Data Integration & Mock Isolation (Frontend + Services)
- **Implemented:**
  - `frontend/src/services/mapService.js` queries `/api/v1/analytics/risk-map/`, checks `import.meta.env.VITEST`, and falls back gracefully with explicit metadata (`is_mock: true`, `fallback_reason`).
  - `frontend/src/components/map/ChennaiRiskMap.jsx` dynamically renders verified PostGIS layers (`VERIFIED GIS`) alongside a `DEMO MOCK` toggle and displays dataset provenance.
- **Partially Implemented:**
  - `frontend/src/services/apiClient.js`: Defines `USE_MOCK_FALLBACK` (`VITE_USE_MOCK_FALLBACK ?? 'true'`) and `requestWithMockFallback(requestFn, mockFn)`. Because `frontend/.env` does not exist and `'true'` is default, `requestWithMockFallback` short-circuits directly to `mockFn()` on all services (`dashboardService.js`, `groundwaterService.js`, `scarcityService.js`, `floodService.js`, `contaminationService.js`, `alertsService.js`, `locationService.js`, `reportsService.js`). Even if `VITE_USE_MOCK_FALLBACK=false`, the `try/catch` block immediately `throw`s instead of optionally falling back cleanly on offline network error.
- **Missing:**
  - API-first request helper with explicit opt-in/offline fallback, per-response provenance state (`is_mock` read from response rather than hardcoded banner/titles), and a `frontend/.env` dev preset (`VITE_USE_MOCK_FALLBACK=false` when Docker backend is running, preserving offline/Vitest mock fallback).
  - Removal of static `(Mock)` / `is_mock: true` strings from JSX headings in `DashboardPage.jsx`, `GroundwaterPage.jsx`, `ScarcityPage.jsx`, `FloodingPage.jsx`, `ContaminationPage.jsx`, `AlertsPage.jsx`, `ReportsPage.jsx`, and `AppShell.jsx`, replacing them with dynamic `data.is_mock` badges (`VERIFIED POSTGIS DATA` vs `DEMO / MOCK DATA`).

### 2. Historical Analytics, Descriptive Insights & Integrity Rules
- **Implemented:**
  - PostGIS tables store genuine historical data (`Location`, `DatasetSource`, `GroundwaterData`, `EnvironmentalData`, `WaterQualityData`) cleanly separated from `Prediction` (`ml_engine`).
- **Partially Implemented / Integrity Violation Risk:**
  - Ad-hoc linear scoring functions sit inside historical data endpoints:
    - `backend/apps/analytics/views.py`: `DashboardAnalyticsView` (lines 67–99) and `RiskMapGeoJSONView` (lines 289–312).
    - `backend/apps/groundwater/views.py`: `GroundwaterMeasurementsView` (lines 102–117).
    - `backend/apps/scarcity/views.py`: `ScarcityAssessmentsView` (lines 65–75).
    - `backend/apps/flooding/views.py`: `FloodFactorsView` (lines 59–82).
    - `backend/apps/contamination/views.py`: `ContaminationMeasurementsView` (`_score_sample`, lines 22–30).
  - **Audit Verdict:** While labelled "provisional", calculating uncalibrated `risk_score` values inside observation endpoints conflicts with *"No unsupported risk scores"* and *"No fabricated AI predictions"*.
- **Missing (Descriptive Replacement Needed):**
  - Replace inline `risk_score` computation on observation GET endpoints with **pure descriptive metrics** (`null` for `risk_score` unless retrieved from a validated `Prediction`):
    - **Groundwater:** station latest/min/max/median depth (`m bgl`), observed record count, seasonal pre-monsoon vs post-monsoon arithmetic difference (`Δ m`), linear slope indicator (`m/year` across available readings, no extrapolation beyond range), matched Chennai rainfall (`mm`).
    - **Scarcity:** city 6-reservoir total/capacity `%`, active storage (`mcft`), inflow/outflow (`mld`), WTP installed capacity (`1,687 MLD`), 2027 reference demand (`1,230 MLD`), and estimated days-of-storage at current outflow (`storage_mcft / outflow_mcft_per_day`) — strictly `spatial_resolution='city'`.
    - **Flood Susceptibility (Static):** ward/zone elevation (`m`), SWD drain count & length density (`km / sq km`), CFLOWS hazard overlap `%`, 2015/2020 hotspot count inside geometry (`ST_Contains`), and categorical susceptibility tier grounded directly in CFLOWS + FABDEM bands without fake ML probability scores.
    - **Water Quality:** station parameter min/median/max/latest (`pH`, `TDS`, `Nitrate`, `Turbidity`, `DO`), count of parameters exceeding BIS IS 10500 / CPCB reference values (`reference_exceedances`), non-null parameter completeness %, and explicit `potability_status: "undetermined_insufficient_lab_evidence"`.

### 3. Module Pages & Filters (`Groundwater`, `Scarcity`, `Flooding`, `Contamination`, `Dashboard`, `RiskMap`)
- **Dashboard (`DashboardPage.jsx` + `DashboardAnalyticsView`):**
  - Currently mixes station readings globally into `groundwater_trend`, hardcodes `res: zone` for scarcity KPI (`DashboardPage.jsx:179`), and passes no city/date filter parameters.
  - Needs verified counts per module (`33` GW stations, `6` reservoirs, `200` wards / `15` zones / `380` hotspots, `77` WQ stations), latest reservoir storage summary, static flood distribution, and honest status when `recent_predictions` is empty (hide/collapse AI Prediction Activity until Member 1 registers models or user runs explicit Mock Stub Sandbox).
- **Risk Map (`RiskMapPage.jsx` + `ChennaiRiskMap.jsx` + `RiskMapGeoJSONView`):**
  - Missing GWR Blocks (`chennai_gwr_blocks_4326.geojson`, `16` blocks) and Water Bodies / Drains overlays as opt-in layers, zone-to-ward drilldown (`parent_id`), and descriptive metric choropleths (elevation `m`, drain density, GW depth `m bgl`) rather than uncalibrated heuristic `risk_score`.
- **Groundwater (`GroundwaterPage.jsx` + `GroundwaterMeasurementsView`):**
  - `GroundwaterMeasurementsView` silently falls back to `latest_station` if selected `location_id` is a ward/zone without warning the UI; ignores `dateRange` (`1y`, `5y`, `10y`, `all`); compares stations using N+1 queries; doesn't join Chennai district IMD / TN telemetry rainfall when station rainfall is absent.
- **Water Scarcity (`ScarcityPage.jsx` + `ScarcityAssessmentsView`):**
  - **Gap:** `ScarcityAssessmentsView` returns `reservoirs` (`6` Chennai lakes from `chennai_supply_reservoirs.json`) and `resolution_notice`, **yet `ScarcityPage.jsx` neither renders the 6 reservoirs nor renders `resolution_notice`**. Its table is mislabelled `Zone Supply–Demand Breakdown`. Should display 6-reservoir storage bar/capacity chart, storage % KPI, outflow vs WTP capacity, and hide/relocate zone breakdown strictly to city/reservoir table.
- **Flood Susceptibility (`FloodingPage.jsx` + `FloodFactorsView`):**
  - **Gap:** `FloodingPage.jsx` ignores `resolution=zone|ward`, passes no selected zone/ward filter, tries to plot `rainfall_mm` and `impervious_surface_pct` (both `null` on real PostGIS rows -> empty Recharts chart!), and doesn't show CFLOWS hazard band distribution or `2015`/`2020` hotspot counts per ward/zone computed via PostGIS.
- **Water Quality (`ContaminationPage.jsx` + `ContaminationMeasurementsView`):**
  - **Bug:** Lines 30 & 132 crash if `data.samples` is empty (`activeSample.ph`).
  - **Gaps:** No source filter (`TN SW GW Groundwater` vs `CPCB Surface Water`), no station comparison view, `TrendChart` drops lines when `dissolved_oxygen_mg_l` or `turbidity_ntu` is `null` (`connectNulls` missing), `'Unverified Mock'` badge renders even for real CPCB/TN SW GW records (`lab_verified=False` should show `'Historical Observation (Potability Unverified)'` when `is_mock=False`), and `Assess` form endpoint isn't wired to a screening UI panel safely or guarded.

### 4. Global Filters & Navigation Context (`FilterContext.jsx`, `LocationSelector.jsx`)
- `FilterContext.jsx`: Declares `dateRange` / `setDateRange` (`'6m'`), unused by every page and API call. `locationService.list()` loads all locations in one shot; once mock fallback is disabled, 330+ locations load into every `Select` dropdown with no grouping by `location_type` or parent zone search.
- `LocationSelector.jsx`: Needs search/type grouping (`zone`, `ward`, `station`, `city`) or a dedicated `FilterBar` with city/zone/station cascades.

### 5. Authentication & Role-Based Permissions (`apps/users/`, `permissions.py`, Frontend)
- **Backend:** `User` model (`admin`, `analyst`, `viewer`), `JalnetraTokenObtainPairSerializer`, `LoginView`, `RefreshView`, `MeView`, and `AnalystOrDemoWritePermission` exist.
- **Backend Gaps:**
  - `ALLOW_DEMO_PUBLIC_WRITES=true` default leaves `POST /predict/`, `PATCH /alerts/acknowledge/`, `PATCH /alerts/resolve/` open anonymously.
  - `UserView` has no `/api/v1/auth/logout/` (token blacklist or client revoke) or `/api/v1/auth/register/` (optional viewer signup) / role enforcement tests for `viewer` (403 Forbidden on write vs `analyst` 200 OK — currently `test_strict_auth_mode_blocks_unauthenticated_write` only tests anonymous `401`, not authenticated `viewer` role returning `403`!).
- **Frontend Gaps:**
  - Zero `AuthContext`, Login page/modal (`/login` or topbar sign-in), `localStorage`/session token handling, Axios Bearer interceptor + 401 refresh retry in `apiClient.js`, or read-only viewer UI disabling Acknowledge/Resolve/Predict controls for unauthenticated/`viewer` sessions.
  - `PreferencesContext.jsx` hardcodes `displayName: 'Samay'` and `roleLabel: 'Member 2 · Analyst'` instead of reading authenticated `/auth/me/` user or `'Guest Viewer'`.

### 6. Alerts & Notification Workflows (`apps/alerts/`, `AlertContext.jsx`, `AlertsPage.jsx`, `TopHeader.jsx`)
- **Backend Gaps:**
  - `AlertListView` returns mock alerts (`is_mock=True`) without filtering `is_mock=False` when real data exists or providing `include_mock` isolation like other views.
  - Zero real observation screening alert generator (e.g., deterministic Django management command `generate_observation_alerts` flagging real stations with high nitrate/TDS or steep groundwater decline cleanly tagged `is_mock=False` and `prediction=None`).
  - `AlertListView` is unpaginated (`list(qs)`).
- **Frontend Gaps:**
  - `AlertsPage.jsx` badge still hardcodes `badge="is_mock: true"` regardless of API payload.
  - `SettingsPage.jsx` lets user set `prefs.notifySeverity` (`all`, `high_critical`, `critical_only`), but `TopHeader.jsx` completely ignores `prefs.notifySeverity` when filtering dropdown notifications and `activeCount` badge!

### 7. Reports, Provenance & Data Exports (`analytics/views.py`, `ReportsPage.jsx`)
- **Backend Gaps:**
  - `AnalyticsTrendsView` (`/analytics/trends/`) and `ReportsExportView` (`/analytics/reports/export/`) ONLY export `Prediction` rows — yielding `0` verified real-data rows when mock data is excluded!
  - No endpoint returns all `DatasetSource` entries (`/api/v1/analytics/provenance/` or `/api/v1/locations/datasets/`), so provenance audits miss 7 of the 8 real Chennai sources.
- **Frontend Gaps:**
  - `ReportsPage.jsx` generates CSV/JSON client-side (`Blob`) instead of streaming `/api/v1/analytics/reports/export/?format=csv|json` (which handles full filtered queries + provenance headers cleanly).
  - Default date window `2026-07-01..2026-12-31` misses historical `1972–2025` groundwater & water-quality observations completely.

### 8. API Validation, Pagination, PostGIS & DB Optimisation
- **Pagination:** `settings.py` defines `PageNumberPagination` (`PAGE_SIZE = 50`), yet NO view in the entire backend uses `pagination_class` / `GenericAPIView` — every endpoint manually returns custom dicts or raw list slices (`[:80]`, `[:200]`).
- **Validation:** Query parameters (`from`, `to`, `resolution`, `module`, `location_id` UUID format) lack consistent DRF serializer validation across `groundwater`, `scarcity`, `flooding`, `contamination`, and `analytics` (passing invalid UUIDs to `location_id` raises `ValidationError` 500 or bypasses `get` checks instead of structured `400`).
- **PostGIS & Query Performance:**
  - `RiskMapGeoJSONView` executes 1–3 queries per location (`200 wards` = ~400+ queries). Replace with `Subquery` / `Prefetch` / latest observation annotation!
  - MultiPolygon geometries (`200` wards ~2.17 MB) serialized raw via `json.loads(geom.geojson)` on every `/risk-map/` request; use PostGIS `ST_SimplifyPreserveTopology(geom, 0.0005)` (in `AsGeoJSON` or GEOS `.simplify(0.0005, preserve_topology=True)`) and conditional `ETag`/`Cache-Control` headers for static boundaries.
  - Ingest `chennai_gwr_blocks_4326.geojson`, `chennai_flood_hotspots_combined_4326.geojson`, and `chennai_rivers_4326.geojson` cleanly into PostGIS spatial models or indexed lookup cache (plus spatial `ST_Contains` ward hotspot counts) rather than reading raw files from disk on every HTTP request.
  - Add composite indexes `(is_mock, recorded_at)` / `(is_mock, sampled_at)` on `GroundwaterData`, `EnvironmentalData`, `WaterQualityData`, and `Alert`.

### 9. ML Readiness Check (`ml_engine/` + `ml_integration/`)
- **Status:** Well-isolated. `ModelVersion` and `Prediction` schemas, `ml_integration/contracts/*.schema.json` (`jsonschema` verified), `confidence_score: null` enforcement, `ALLOW_MOCK_ML` toggle, and `/api/v1/ml/health/` already adhere strictly to Member 1 handoff contracts. **No structural changes needed to `contracts/`, only optional frontend banner improvements distinguishing descriptive PostGIS analytics (real data) from scenario forecast stubs (`is_mock: true` until Member 1 delivers models).**

### 10. Deployment Readiness (`Dockerfile`, `docker-compose.yml`, `settings.py`)
- `backend/Dockerfile` runs `python manage.py runserver 0.0.0.0:8000` (`DEBUG=True` default). Production requires `gunicorn`, `whitenoise` (for Django admin/static files), `DEBUG=False`, strict `ALLOWED_HOSTS`, `SECRET_KEY` assertion, DRF throttling (`AnonRateThrottle`, `UserRateThrottle`), and removing automatic mock seeding on prod boot (`SEED_MOCK_ON_BOOT=false` env guard in `entrypoint.sh`).
- Frontend has no `Dockerfile` / Nginx SPA fallback (`try_files $uri /index.html`) + `/api/` reverse-proxy configuration or `docker-compose.prod.yml`.

---

## Part 3 — Member 2 Independent Completion Roadmap

Tasks are sequenced into **5 clean sub-phases (Phase 4B → Phase 4F)** with strict dependencies, exact target files, priority labels, and verification gates.

```
[Phase 4B: Integrity, GIS & Backend Query Optimization]
        │
        ▼
[Phase 4C: Descriptive Analytics, Pagination & Reports API]
        │
        ├──────────────────────────────┐
        ▼                              ▼
[Phase 4D: Frontend Live Data]   [Phase 4E: Auth, RBAC & Alerts]
        │                              │
        └──────────────┬───────────────┘
                       ▼
[Phase 4F: Resilience, Responsive UX & Deployment Readiness]
```

---

### Sub-Phase 4B — Scientific Integrity, Query Performance & GIS Optimization
**Dependencies:** Current Phase 4 baseline. Must run before Phase 4C/4D so frontend never consumes unvalidated scores or hits N+1 slowdowns.

| Priority | Task | Files Involved | Details |
|---|---|---|---|
| **Critical** | **Remove unsupported inline `risk_score` formulas from historical views** | `backend/apps/analytics/views.py`, `groundwater/views.py`, `scarcity/views.py`, `flooding/views.py`, `contamination/views.py` | Return `risk_score: null` on historical observation summaries (or rename descriptive fields like `elevation_drainage_tier`, `exceedance_count`, `storage_pct`), keeping `risk_score` exclusively for ML `Prediction` / explicit Mock Predictor outputs (`ml_engine`). |
| **Critical** | **Fix RiskMap & Groundwater N+1 queries + add DB indexes** | `backend/apps/analytics/views.py`, `groundwater/views.py`, `groundwater/models.py`, `analytics/models.py`, `contamination/models.py`, `alerts/models.py` | Replace per-location loops with Django ORM `Subquery`/`OuterRef` latest-record annotations + `select_related`; add DB indexes on `(is_mock, recorded_at)` / `(is_mock, sampled_at)` / `(is_mock, status)` via migrations. |
| **High** | **Add PostGIS GeoJSON simplification & caching + spatial overlays** | `backend/apps/locations/views.py`, `analytics/views.py`, `gis_data/scripts/04_flood_drainage_terrain.py` | Apply geometry simplification (`simplify(0.0005, preserve_topology=True)`) for list/overview polygons; store/serve `16` GWR blocks, `hotspots`, and `rivers` cleanly from PostGIS or pre-parsed indexed structures with `Cache-Control` / `ETag` headers; compute ward hotspot counts via `ST_Contains`. |
| **High** | **Strict query param serializer validation across all GET views** | `backend/apps/*/serializers.py`, `backend/apps/*/views.py` | Validate `location_id` (UUID), `from`/`to` dates, `city`, `resolution`, `module`, and `page`/`page_size` consistently via serializer `400 validation_error` responses (fixing any 500s on bad UUIDs). |

**Verification Criteria (4B):**
- `pytest` passes verifying: (a) invalid UUID query params return HTTP `400` structured `error` JSON; (b) `assertNumQueries` confirms `RiskMapGeoJSONView` (`ward`, `200` polygons) runs in `<= 6` SQL queries total (down from `400+`); (c) observation endpoints never fabricate `risk_score` for historical measurements (`risk_score` is `None` or omitted in favor of descriptive metrics).

---

### Sub-Phase 4C — Rich Descriptive Analytics, Pagination & Historical Reports API
**Dependencies:** Phase 4B complete.

| Priority | Task | Files Involved | Details |
|---|---|---|---|
| **Critical** | **Descriptive Scarcity & 6-Reservoir API** | `backend/apps/scarcity/views.py`, `backend/apps/scarcity/urls.py` | Expose verified `6` Chennai reservoirs (`total_storage_mcft`, `% full`, `inflow_cusecs`, `outflow_cusecs`, `outflow_mld`, `wtp_installed_capacity_mld`, `estimated_days_of_supply`) cleanly via DB/processed manifest, strictly tagged `spatial_resolution='city'`, with `zone_breakdown` omitted when using real `city`-resolution data. |
| **High** | **Descriptive Groundwater multi-station & rainfall analytics** | `backend/apps/groundwater/views.py` | Support `from`/`to`/`range` (`1y`, `5y`, `10y`, `all`), `location_ids` (multi-station comparison), descriptive metrics (latest, min, max, median, net change `m`, reading count), and automatic fallback pairing to Chennai IMD district / TN telemetry rainfall by year-month. |
| **High** | **Descriptive Static Flood & Water Quality analytics + Pagination** | `backend/apps/flooding/views.py`, `contamination/views.py`, `locations/views.py` | Add `source_type` filter (`groundwater_tn` vs `surface_cpcb`) & station aggregation + BIS/CPCB exceedance counters (with zero potability claims!) in contamination; wire DRF `PageNumberPagination` cleanly onto `locations/`, `contamination/measurements/`, `alerts/`, and `predictions/`. |
| **High** | **Expose full `DatasetSource` Provenance & Historical Reports Export** | `backend/apps/analytics/views.py`, `analytics/urls.py`, `locations/views.py` | Add `/api/v1/analytics/provenance/` listing all verified `DatasetSource` rows; extend `/analytics/trends/` and `/analytics/reports/export/` to support `report_type=historical|predictions|all` (defaulting `historical` so real Chennai observations export cleanly in CSV/JSON with provenance headers). |
| **Medium** | **Deterministic real-data screening alerts command + isolation** | `backend/apps/alerts/views.py`, `alerts/management/commands/generate_screening_alerts.py` | Filter `AlertListView` to `is_mock=False` when non-mock alerts exist (`include_mock` toggle); add idempotent screening command flagging observed Chennai extremes (e.g., high nitrate/TDS exceedances, multi-year groundwater drop) cleanly with `prediction=None`, `is_mock=False`. |

**Verification Criteria (4C):**
- `pytest` confirms pagination envelopes (`count`, `next`, `previous`, `results`) on `locations/`, `contamination/measurements/`, `alerts/`, and `predictions/`.
- `/api/v1/analytics/reports/export/?format=csv&report_type=historical` exports real PostGIS records with accurate `source`, `dataset_date`, and `licence` headers without fabricated predictions.
- `/api/v1/scarcity/assessments/` returns all `6` CMWSSB reservoirs with `spatial_resolution: "city"`.

---

### Sub-Phase 4D — Frontend Real-Data Switch & Module Page Modernization
**Dependencies:** Phases 4B & 4C APIs live and tested.

| Priority | Task | Files Involved | Details |
|---|---|---|---|
| **Critical** | **Switch `apiClient.js` to API-first with explicit offline fallback & provenance detection** | `frontend/src/services/apiClient.js`, `frontend/.env.example`, `AppShell.jsx`, `MockDataBanner.jsx` | Refactor `requestWithMockFallback` so it always attempts live Django API first (except in Vitest or explicit offline fallback), catches network errors only when `USE_MOCK_FALLBACK` is enabled, sets `is_mock` dynamically from API response metadata, and shows an explicit `VERIFIED POSTGIS DATA` vs `DEMO / MOCK FALLBACK` header banner in `AppShell.jsx`. |
| **Critical** | **Wire `ScarcityPage.jsx` to verified City & 6-Reservoir data** | `frontend/src/pages/ScarcityPage.jsx` | Display `data.resolution_notice` prominently, render the **6-Reservoir Storage & Outflow Comparison** chart + table (`Red Hills`, `Chembarambakkam`, `Poondi`, `Cholavaram`, `Veeranam`, `Kannankottai`), show city WTP capacity (`1,687 MLD`) vs demand reference (`1,230 MLD`), and remove misleading `Zone Breakdown` when `spatial_resolution === 'city'`. |
| **High** | **Wire `DashboardPage.jsx`, `GroundwaterPage.jsx`, `FloodingPage.jsx`, `ContaminationPage.jsx`** | `DashboardPage.jsx`, `GroundwaterPage.jsx`, `FloodingPage.jsx`, `ContaminationPage.jsx`, corresponding `services/*.js` | • **Dashboard:** Drive KPI cards, module resolutions (`city`/`station`/`zone`), and charts directly from live DB; separate historical observations from optional Member 1 `Prediction` card.<br>• **Groundwater:** Wire timeframe selector (`1Y`, `5Y`, `10Y`, `All`), multi-station compare, and paired IMD/TN rainfall bars; clearly tag `Run Forecast` form as *Pre-ML Scenario Stub (`mock-stub-v0`)* until Member 1 integrates.<br>• **Flooding:** Add `Zones (15)` vs `Wards (200)` switcher, pass `selectedLocationId`, plot real Elevation vs Drainage Density + CFLOWS hazard %, remove blank impervious/rainfall placeholder chart on historical view.<br>• **Contamination:** Fix empty `samples` crash (`activeSample?.ph ?? '—'`), add `Groundwater (TN SW GW)` vs `Surface River (CPCB)` filter, `connectNulls` on sparse trend charts, BIS reference indicators, pagination controls, and honest `'Historical Station Record (Potability Unverified)'` badge (`is_mock=False`). |
| **High** | **Make Global Filters & Map Cascading Fully Functional** | `FilterContext.jsx`, `LocationSelector.jsx`, `RiskMapPage.jsx`, `ChennaiRiskMap.jsx`, `TopHeader.jsx` | Group `LocationSelector` by `location_type` + searchable filtering (scalable to 330+ locations); wire `dateRange` in `FilterContext` to `GroundwaterPage`, `ContaminationPage`, and `ReportsPage`; add zone->ward drilldown and `GWR Blocks` / `Elevation` descriptive layer styling on `ChennaiRiskMap.jsx`. |
| **Medium** | **Connect `ReportsPage.jsx` to backend Provenance & Export endpoints** | `frontend/src/pages/ReportsPage.jsx`, `frontend/src/services/reportsService.js` | Switch report table to historical + provenance audit mode by default (`DatasetSource` registry list for all 8 datasets), fix default date bounds (`1972–2026`), and trigger real file download from `/api/v1/analytics/reports/export/`. |

**Verification Criteria (4D):**
- Vitest component/page suite passes covering both real-shaped API responses (via mocked `apiClient` responses) AND offline fallback mode (`MockDataBanner` shown), plus zero crash on empty arrays across all 4 module pages.
- Manual/automated HTTP verification confirms zero `(Mock)` strings appear when connected to live Docker PostGIS backend, except on explicit `mock-stub-v0` forecast submissions.

---

### Sub-Phase 4E — Frontend Authentication, RBAC & Live Alerts Workflows
**Dependencies:** Phase 4D service client ready (specifically `apiClient.js` refactored).

| Priority | Task | Files Involved | Details |
|---|---|---|---|
| **High** | **Add JWT `AuthContext`, Login Page/Modal & Axios Interceptor** | `frontend/src/context/AuthContext.jsx`, `services/apiClient.js`, `services/authService.js`, `pages/LoginPage.jsx` (or Modal), `TopHeader.jsx`, `PreferencesContext.jsx` | Store access/refresh JWT in session storage, auto-attach `Authorization: Bearer` header, auto-refresh on `401` once before logging out, hydrate real user (`username`, `role`, `organization`) from `/api/v1/auth/me/`, and replace hardcoded `'Samay' / 'Member 2 · Analyst'` in `PreferencesContext.jsx`. |
| **High** | **Role-Based Action Guarding (Frontend + Backend Tests)** | `backend/apps/users/views.py`, `backend/tests/test_jalnetra_api.py`, `frontend/src/pages/AlertsPage.jsx`, `GroundwaterPage.jsx`, `ScarcityPage.jsx`, `FloodingPage.jsx` | Add `/api/v1/auth/logout/` or explicit `viewer` (`403`) vs `analyst`/`admin` (`200`) backend RBAC tests with `ALLOW_DEMO_PUBLIC_WRITES=false`; disable/lock write actions (`Acknowledge`, `Resolve`, scenario POSTs) cleanly in UI for `viewer` or unauthenticated sessions with clear sign-in prompt. |
| **Medium** | **Alerts Filtering, `notifySeverity` Enforcement & Sync** | `frontend/src/context/AlertContext.jsx`, `AlertsPage.jsx`, `TopHeader.jsx` | Filter `TopHeader.jsx` notification badge/list according to `prefs.notifySeverity` (`all`, `high_critical`, `critical_only`), handle API PATCH error states gracefully without stale optimistic UI, and add pagination/provenance badges in `AlertsPage.jsx`. |

**Verification Criteria (4E):**
- Backend `pytest` verifies `viewer` role receives HTTP `403` on `/alerts/<id>/acknowledge/` and `/groundwater/predict/` when `ALLOW_DEMO_PUBLIC_WRITES=false`, while `analyst` / `admin` succeed.
- Frontend Vitest confirms Login flow populates user header, refreshes expired tokens cleanly, filters TopHeader alerts per `notifySeverity`, and gates mutation buttons by role.

---

### Sub-Phase 4F — Resilience, Empty/Offline States, Responsive Polish & Deployment Hardening
**Dependencies:** Phases 4B–4E complete.

| Priority | Task | Files Involved | Details |
|---|---|---|---|
| **High** | **Complete Empty/Offline/Race-Safe States across Frontend** | `frontend/src/hooks/useAsyncData.js`, `TopHeader.jsx`, `GroundwaterPage.jsx`, `ScarcityPage.jsx`, `FloodingPage.jsx`, `ContaminationPage.jsx`, `DashboardPage.jsx` | Add `AbortController` cancellation in `useAsyncData.js` to prevent stale filter responses overwriting newer selections; render `<EmptyState />` with `"Reset Filters"` action on zero-row filters; add live backend health/offline indicator pill (`/api/v1/health/`) in `TopHeader`/`AppShell`. |
| **Medium** | **Mobile / Tablet Responsive & Accessibility Polish** | `frontend/src/components/ui/DataTable.jsx`, `ChennaiRiskMap.jsx`, `RiskMapPage.jsx` | Verify horizontal table scrollbars, mobile basemap/mode pill wrapping (`360px` viewport), chart null-value tooltips (`formatUnitValue` safe formatting on `null`), and `aria-live` announcements for filter updates. |
| **Medium** | **Production Docker & Django Hardening** | `backend/Dockerfile`, `backend/requirements.txt`, `backend/entrypoint.sh`, `backend/jalnetra_backend/settings.py`, `frontend/Dockerfile` (new), `docker-compose.prod.yml` (new), `.env.example` | Add `gunicorn` + `whitenoise`, enforce `DEBUG=False` & non-default `SECRET_KEY` check in prod settings, guard `seed_mock_chennai` behind `SEED_MOCK_ON_BOOT` env flag (never auto-run mock seed in prod), add DRF `AnonRateThrottle`/`UserRateThrottle`, and provide multi-stage Nginx frontend container + reverse-proxy compose profile. |

**Verification Criteria (4F):**
- Full backend `pytest` passes (`ALLOW_DEMO_PUBLIC_WRITES=false` & `true`), full Vitest suite passes including empty/offline/RBAC/race-condition specs, `npm run build` succeeds, `docker compose -f docker-compose.prod.yml config` validates cleanly, and production Gunicorn smoke test passes `/api/v1/health/`.

---

## Part 4 — Recommended Execution Order & Approval Gate

1. **Execute Phase 4B first** (removes unsupported scores, fixes N+1 queries & DB indexes, simplifies ward polygons, enforces query validation).
2. **Execute Phase 4C second** (adds verified 6-reservoir scarcity, multi-station groundwater, paginated contamination/locations, dataset provenance API, and historical report CSV/JSON export).
3. **Execute Phase 4D third** (switches React services to live Django API first, wires all 8 pages cleanly to real Chennai data, fixes `ContaminationPage` empty crash & `ScarcityPage` reservoir UI).
4. **Execute Phase 4E fourth** (integrates JWT Auth + RBAC + real alert filtering/screening).
5. **Execute Phase 4F last** (race-safe hooks, offline/empty states, responsive polish, Gunicorn/Nginx production Docker hardening).

**Confirmation Requested:** Please review this audit and approve starting with **Phase 4B** (or specify if you prefer reordering priorities). No code files have been modified during this audit.
