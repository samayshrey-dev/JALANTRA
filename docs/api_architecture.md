# JALNETRA — REST API Architecture (`/api/v1/`)

## 1. API Design Principles

1. **Versioned Base Path**: `/api/v1/`
2. **Location-First Prediction Requests**: Prediction endpoints prefer `location_id` (or `location_code`) so Django automatically retrieves stored, provenance-tagged historical/environmental features from PostgreSQL/PostGIS. Optional validated overrides may be provided for scenario testing without mutating historical records.
3. **Strict Input & Unit Validation**: DRF serializers enforce field types, physical bounds, units, and valid `location_id` references before calling `ml_engine`.
4. **Transparent Provenance**: Every response explicitly reports:
   - `study_city` (default: `"Chennai"`)
   - `spatial_resolution` (`ward`, `zone`, `station`, `district`)
   - `is_mock` (`true` or `false`)
   - `data_source` / `model_version`
   - `confidence_score` (`null` unless the model provides a validated confidence estimate)
   - `risk_threshold_note`: explicit note when provisional `0.00–1.00` bands (`0.00–0.29` Low, `0.30–0.49` Moderate, `0.50–0.74` High, `0.75–1.00` Critical) are used.
5. **GeoJSON Standard**: Spatial endpoints return RFC 7946 GeoJSON in **EPSG:4326**.

---

## 2. Standard Error Response Format

```json
{
  "error": {
    "code": "validation_error",
    "message": "Invalid input parameters.",
    "details": {
      "ph": ["Ensure this value is between 0 and 14."]
    }
  }
}
```

---

## 3. Endpoints Specification

### 3.1 Authentication (`/api/v1/auth/`)
- **`POST /api/v1/auth/login/`**: Authenticate user and issue JWT `access` / `refresh` tokens plus user role.
- **`POST /api/v1/auth/refresh/`**: Refresh expired `access` token.
- **`GET /api/v1/auth/me/`**: Return current authenticated user profile (`id`, `username`, `role`).

---

### 3.2 Dashboard Statistics
- **Endpoint**: `GET /api/v1/analytics/dashboard/`
- **Purpose**: Aggregate latest KPIs across all 4 modules, active alert counts, dataset coverage summary, and recent predictions for the selected city/location.
- **Query Params**: `city=Chennai` (default), `location_id` (optional UUID), `days=30` (`1..365`).
- **Response (`200 OK`)**:
  ```json
  {
    "study_city": "Chennai",
    "reference_authority": "Greater Chennai Corporation",
    "summary": {
      "active_alerts": 4,
      "locations_monitored": 0,
      "module_coverage": {
        "groundwater": { "resolution": "station", "latest_risk_level": "high" },
        "scarcity": { "resolution": "zone", "latest_risk_level": "moderate" },
        "flooding": { "resolution": "ward", "latest_risk_level": "high" },
        "contamination": { "resolution": "station", "latest_risk_level": "moderate" }
      }
    },
    "risk_band_scale": {
      "scale": "0.00-1.00",
      "provisional": true,
      "bands": { "low": [0, 0.29], "moderate": [0.3, 0.49], "high": [0.5, 0.74], "critical": [0.75, 1.0] }
    },
    "is_mock": true
  }
  ```

---

### 3.3 Location Data & Spatial Boundaries
- **`GET /api/v1/locations/`**
  - **Purpose**: Paginated list of cities, GCC zones, wards, and monitoring stations.
  - **Query Params**: `city=Chennai`, `type=ward|zone|station|district|city`, `parent_id`, `search`.
  - **Validation**: `type` checked against allowed enum; `parent_id` validated as UUID.
- **`GET /api/v1/locations/{id}/`**
  - **Purpose**: Detailed location metadata, parent hierarchy, and available module data coverage.
- **`GET /api/v1/locations/geojson/`**
  - **Purpose**: Return verified location geometries as GeoJSON `FeatureCollection` (`EPSG:4326`).
  - **Query Params**: `city=Chennai`, `type=ward|zone|station`, `bbox=minLon,minLat,maxLon,maxLat`.
  - **Validation**: `bbox` coordinates must lie within `[-180, 180]` longitude and `[-90, 90]` latitude with `min < max`. Features with no verified geometry are omitted rather than fabricated.

---

### 3.4 Unified Risk Map Data
- **Endpoint**: `GET /api/v1/analytics/risk-map/`
- **Purpose**: GeoJSON `FeatureCollection` joining locations with the latest risk score/band for the requested module(s).
- **Query Params**: `city=Chennai`, `module=groundwater|scarcity|flooding|contamination|all`, `location_type=ward|zone|station`.
- **Validation**: Strict enum check; if a module lacks ward-level data (e.g., only station-level data exists), the endpoint returns features at their true supported resolution (`station` or `zone`) rather than interpolating unsupported ward labels.

---

### 3.5 Groundwater Prediction & Historical Measurements
- **`GET /api/v1/groundwater/measurements/`**
  - **Purpose**: Retrieve historical `GroundwaterData` (`m bgl`) for a location and date range.
  - **Query Params**: `location_id`, `from`, `to` (`from <= to`).
- **`POST /api/v1/groundwater/predict/`**
  - **Purpose**: Execute `predict_groundwater(input_data)` using stored features for `location_id` (with optional validated scenario overrides).
  - **Request Body**:
    ```json
    {
      "location_id": "uuid",
      "horizon_days": 30,
      "overrides": {
        "rainfall_mm": 120.5,
        "extraction_rate_mld": 14.2
      }
    }
    ```
  - **Validation**: Valid `location_id`; `horizon_days` integer `1..365`; `current_depth_m >= 0`; `rainfall_mm >= 0`; `extraction_rate_mld >= 0`. Fails with `422` if required stored features are missing and not supplied.
  - **Response (`201 Created`)**: Saved `Prediction` object including `predicted_value`, `prediction_unit` (`"m_bgl"`), `risk_score`, `risk_level`, `confidence_score` (`null` unless model-validated), `analysis_resolution`, `model_version`, `input_provenance`, and `is_mock`.

---

### 3.6 Water Scarcity Prediction
- **`GET /api/v1/scarcity/assessments/`**
  - **Purpose**: Historical `EnvironmentalData` supply vs. demand (`MLD`) comparisons.
- **`POST /api/v1/scarcity/predict/`**
  - **Purpose**: Execute `predict_scarcity(input_data)` from stored supply, demand, population, and rainfall records for `location_id`.
  - **Request Body**: `{ "location_id": "uuid", "horizon_days": 30, "overrides": { "water_supply_mld": 42.0, "water_demand_mld": 58.0 } }`
  - **Validation**: `water_supply_mld >= 0`, `water_demand_mld >= 0`, `population > 0`, `rainfall_mm >= 0`, `horizon_days` in `1..365`.
  - **Response (`201 Created`)**: `Prediction` record with `risk_score`, `risk_level`, `supply_demand_gap_mld`, `confidence_score` (`null` unless validated), `analysis_resolution`, and `is_mock`.

---

### 3.7 Urban Flood Susceptibility
- **`GET /api/v1/flooding/factors/`**
  - **Purpose**: Terrain, drainage, and rainfall susceptibility factors stored for a location.
- **`POST /api/v1/flooding/susceptibility/`**
  - **Purpose**: Execute `predict_flood(input_data)` to compute **static/scenario flood susceptibility** (explicitly NOT real-time flood forecasting).
  - **Request Body**: `{ "location_id": "uuid", "overrides": { "rainfall_mm": 180.0 } }`
  - **Validation**: `rainfall_mm >= 0`, `slope_deg` in `0..90`, `drainage_capacity_index` in `0..1`, `impervious_surface_pct` in `0..100`.
  - **Response (`201 Created`)**: `Prediction` with `risk_score`, `risk_level`, `disclaimer: "Flood susceptibility mapping only; not a real-time flood forecast."`, `analysis_resolution`, `confidence_score`, and `is_mock`.

---

### 3.8 Water Contamination Assessment
- **`GET /api/v1/contamination/measurements/`**
  - **Purpose**: Historical `WaterQualityData` samples with `lab_verified` and `dataset_source` metadata.
- **`POST /api/v1/contamination/assess/`**
  - **Purpose**: Execute `predict_contamination(input_data)` using latest stored `WaterQualityData` for `location_id` (or validated sample overrides).
  - **Request Body**: `{ "location_id": "uuid", "sample_id": "optional-uuid", "overrides": { "ph": 7.1, "tds_mg_l": 640 } }`
  - **Validation**: `ph` in `0..14`; `tds_mg_l`, `turbidity_ntu`, `dissolved_oxygen_mg_l`, `nitrate_mg_l`, `fecal_coliform_cfu` all `>= 0`. Never returns a "safe/unsafe" potable claim without validated evidence; returns indicator-based risk classification + `evidence_status` (`lab_verified` vs. `unverified`/`mock`).

---

### 3.9 Prediction History
- **Endpoint**: `GET /api/v1/predictions/` and `GET /api/v1/predictions/{id}/`
- **Purpose**: Auditable history of ML predictions separate from historical measurements.
- **Query Params**: `city`, `module`, `location_id`, `risk_level`, `is_mock`, `from`, `to`.

---

### 3.10 Alerts
- **`GET /api/v1/alerts/`**: Filterable by `city`, `status` (`active`, `acknowledged`, `resolved`), `severity`, `module`.
- **`PATCH /api/v1/alerts/{id}/acknowledge/`**: Authenticated `analyst`/`admin` marks alert acknowledged with timestamp and user ID.
- **`PATCH /api/v1/alerts/{id}/resolve/`**: Authenticated `analyst`/`admin` resolves an alert.

---

### 3.11 Analytics & Reports
- **`GET /api/v1/analytics/trends/`**: Time-series aggregation of historical observations vs. predictions for Recharts visualizations.
- **`GET /api/v1/analytics/reports/export/`**: Generates downloadable JSON or CSV reports with explicit dataset provenance (`source`, `date`, `resolution`, `licence`) and `is_mock` flags.
- **`GET /api/v1/ml/health/`**: Reports loaded `ModelVersion` statuses across the 4 modules (`loaded` vs. `mock_fallback` vs. `unavailable`).
