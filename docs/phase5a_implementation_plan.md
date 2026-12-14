# JALNETRA — Phase 5A Implementation Plan

**Scope:** Approved Phase 5A deliverables only (no Phase 5B/5C external dataset ingestion, no ML model fabrication, no unsupported forecasts or ward-level water demand).

## 1. Deliverables & Architecture

### 1.1 Correct Dataset Temporal Metadata (`DatasetSource`)
- **Problem Identified in Audit:** TN SW GW Water Quality (`1972-08-01` to `2023-07-13`) and CPCB NWMP Surface Water Quality (`2021-01-06` to `2021-12-03`) currently store placeholder `dataset_date = 2025-12-31`, and `DatasetSource` lacks explicit start/end temporal bounds and update cadence fields.
- **Backend Changes:**
  - Extend `apps.locations.models.DatasetSource` with:
    - `temporal_start` (`DateField`, nullable)
    - `temporal_end` (`DateField`, nullable)
    - `update_frequency` (`CharField(max_length=80)`, blank default)
    - `last_synced_at` (`DateTimeField`, nullable)
  - Add migration `apps/locations/migrations/0003_datasetsource_temporal_metadata.py` with a reversible schema migration + targeted `RunPython` backfill fixing real Chennai `DatasetSource` records (`is_mock=False`) based on audited observation spans.
  - Update `gis_data/scripts/02_groundwater_rainfall.py` and `gis_data/scripts/05_water_quality.py` so future re-runs write exact observation dates and temporal bounds.
  - Enhance `DatasetSourceSerializer` and `DatasetSourceListView` (`/api/v1/locations/datasets/` and `/api/v1/analytics/provenance/`) to return live `observed_range` (`min_date`, `max_date`) and `parameter_completeness` (actual non-null percentages across `WaterQualityData` and `GroundwaterData`) alongside `temporal_start`, `temporal_end`, `update_frequency`, and `record_counts`.

### 1.2 Groundwater Station Alias Grouping (Non-Destructive)
- **Problem Identified in Audit:** CGWB historical observations contain 7 spelling/suffix split pairs (`ADAYAR_1`/`Adyar`, `Chepauk`/`Chepauk (A)`, `Guindy (CLRI)`/`Guindy(CLRI)`, `K.K.Nagar`/`KK.Nagar`, `Taramani`/`Taramani (NITTR PZ)`/`NITTR, Taramani`, `Vallalar Nagar`/`Vallalar Nagar1`, `Velachery`/`Velacherry`) while distinct numbered stations (`Pallavaram_1`/`Pallavaram_2`) represent separate monitoring points.
- **Backend Changes:**
  - Create `backend/apps/groundwater/aliases.py` with `resolve_station_alias(name)` and `build_alias_groups(records)` helpers.
  - Preserve original `Location.name`, `Location.code`, and `GroundwaterData` records untouched.
  - Enrich `/api/v1/groundwater/measurements/` (`comparisons` items get `alias_group_id`, `canonical_station_name`, `is_aliased_group`, `grouped_raw_names`) and add an `alias_groups` summary list combining member series & descriptive statistics (`min`, `median`, `max`, `net_observed_change_m`, `observation_count`) without merging database IDs.

### 1.3 Ward-Level Terrain & Infrastructure Profile
- **Endpoint:** `GET /api/v1/locations/<str:pk>/profile/` (`LocationProfileView` in `apps/locations/views.py`, using `validate_uuid_param` so malformed UUIDs return structured `HTTP 400`).
- **Data Computed Directly From PostGIS:**
  - Administrative identity: `id`, `name`, `code`, `location_type`, `parent_zone`, `child_ward_count`, `area_sq_km`, `elevation_m`, `elevation_tier`, `population` (when stored).
  - Terrain & infrastructure (`EnvironmentalData` flood susceptibility record): `drain_segments_count`, `drain_length_km`, `drainage_density_km_per_sq_km`, `drainage_capacity_index`, `cflows_high_hazard_sq_km`, `cflows_hazard_overlap_pct`, `historical_hotspot_count`, `source_reference`, provenance.
  - Point monitoring stations inside polygon (`boundary__intersects`) or nearby within `5 km` (projected distance in `EPSG:32644` / `geography=True`), strictly tagged `spatial_resolution: 'station'` with latest groundwater depth (`m bgl`) or latest water-quality indicator reading (`TDS`, `pH`, `Nitrate`).
  - Explicit scientific integrity limitations stating static susceptibility only, no ward-level piped demand, and no drinking-water safety verdict.

### 1.4 Two-Location Comparison
- **Endpoint:** `GET /api/v1/analytics/compare/?location_a=<uuid>&location_b=<uuid>` (`LocationCompareView` in `apps/analytics/views.py`).
- **Validation & Integrity:**
  - Enforces two valid UUIDs (`HTTP 400` on missing/malformed params, `HTTP 404` if either location does not exist, strict `is_mock` isolation).
  - Uses shared profile builder (`build_location_profile`) for both targets.
  - Computes numeric deltas only when `location_a.location_type == location_b.location_type` (or compatible domain stations). Across differing granularities (e.g., `ward` vs `station`), returns `same_granularity: false` and explicit comparability guidance without fabricating cross-scale numbers.

### 1.5 Frontend Phase 5A Views & Components
- **Services:** Update `locationService.js`, `groundwaterService.js`, `reportsService.js`, and `mockDataService.js` cleanly with `getProfile`, `compareLocations`, alias metadata, and offline mock fallbacks.
- **Risk Map Ward/Zone Profile Drawer (`RiskMapPage.jsx` + `WardProfileDrawer.jsx`):** Fetches and displays terrain, drainage density, CFLOWS overlap, 2015/2020 hotspots, and nearby CGWB/WQ monitoring stations (`res: station` notice) plus one-click compare launch.
- **Two-Location Comparison Workspace (`ComparePage.jsx` at `/compare` + sidebar link):** Searchable selectors for Location A & Location B, side-by-side comparison matrix, domain charts for compatible station pairs, and cross-granularity honesty alerts.
- **Interactive Dataset Explorer (`ReportsPage.jsx`):** Upgrades the Dataset Provenance Audit tab with live search, module filtering, true `temporal_start`–`temporal_end` spans, update cadence, snapshot dates, licences, record counts, and parameter completeness bars.
- **CGWB Alias Grouping View (`GroundwaterPage.jsx`):** Adds an Alias Cluster inspector showing unified multi-spelling station statistics while explicitly preserving raw CGWB station IDs and names.

## 2. Verification Plan
- Backend pytest suite via Docker PostGIS container (`test_jalnetra_api.py` extended for Phase 5A endpoints, UUID 400/404 validation, migration checks, alias non-mutation, spatial profile queries, and comparison rules).
- Frontend Vitest suite (`npm --prefix frontend test -- --run`) + production build (`npm --prefix frontend run build`).
- Live API + UI smoke verification confirming verified PostGIS data & offline mock fallback integrity.
