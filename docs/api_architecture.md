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

### 3.0 Health & Readiness
- **`GET /api/v1/health/`**: Public liveness probe reporting `status` (`ok` | `degraded`), `study_city`, `geojson_crs`, `allow_mock_ml`, `db_connected`, `postgis_version`, `gdal_available`, and `gdal_version`.
- **`GET /api/v1/ready/`**: Public readiness probe verifying PostgreSQL connectivity, PostGIS extension, GDAL availability, and zero pending Django migrations (`200 ready` vs `503 not_ready`).

---

### 3.1 Authentication & RBAC (`/api/v1/auth/`)
- **`POST /api/v1/auth/login/`**: Authenticate user and issue JWT `access` (15m default) + `refresh` (7d rotating) tokens plus user profile & role.
- **`POST /api/v1/auth/register/`**: Self-registration endpoint strictly forcing `role='viewer'` (ignores any passed role privileges).
- **`POST /api/v1/auth/refresh/`**: Rotate refresh token (`ROTATE_REFRESH_TOKENS=True`), issue new `access`/`refresh`, and blacklist the previous token.
- **`POST /api/v1/auth/logout/`**: Blacklist active `refresh` token via `rest_framework_simplejwt.token_blacklist`.
- **`GET|PATCH /api/v1/auth/me/`**: Retrieve or update own organization/email; self-modifying `role`, `is_staff`, or `is_superuser` returns `403 permission_denied`.
- **`GET|POST /api/v1/auth/users/`** *(Admin only)*: Paginated user administration directory and user provisioning (`admin` | `analyst` | `viewer`).
- **`GET|PATCH /api/v1/auth/users/{id}/`** *(Admin only)*: Manage user role or active status; blocks self-demotion or self-deactivation (`400`).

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

### 3.10 Alerts & Audit Trail
- **`GET /api/v1/alerts/`**: Paginated alerts isolated from mock fixtures (`include_mock=false` default); filterable by `city`, `status` (`active`, `acknowledged`, `resolved`), `severity`, `module`, `location_id`, `from`, and `to`; returns `status_counts`.
- **`GET /api/v1/alerts/{id}/`**: Full alert record with `source_type` (`observation_rule`, `ml_prediction`, `demo_fixture`), `source_reference`, `prediction_summary`, and immutable `audit_history`.
- **`PATCH /api/v1/alerts/{id}/acknowledge/`**: Authenticated `analyst`/`admin` (`403` for `viewer`) acknowledges an active alert with optional `note`, appending an `AlertAuditLog` entry.
- **`PATCH /api/v1/alerts/{id}/resolve/`**: Authenticated `analyst`/`admin` (`403` for `viewer`) resolves an alert with optional `note`, archiving into `AlertAuditLog`.
- **`POST /api/v1/alerts/sync-observations/`** *(Admin only)*: Evaluates real Chennai BIS IS 10500:2012 station exceedances (`Nitrate > 45 mg/L` or `TDS > 2000 mg/L`) idempotently into verified `Alert` records.

---

### 3.11 Analytics, Provenance & Reports
- **`GET /api/v1/locations/datasets/`** & **`GET /api/v1/analytics/provenance/`**: Complete provenance registry (`source_organization`, `dataset_date`, `spatial_resolution`, `licence`, `is_mock`, and linked record counts).
- **`GET /api/v1/scarcity/reservoirs/`**: CMWSSB 6-reservoir (`Poondi`, `Cholavaram`, `Red Hills`, `Chembarambakkam`, `Kannankottai-Thervoy Kandigai`, `Veeranam`) macro storage, inflow/outflow, and city-level supply-demand gap.
- **`GET /api/v1/analytics/trends/`**: Historical observation series separated cleanly from predictions (`report_type=historical|predictions|all`).
- **`GET /api/v1/analytics/reports/export/`**: Downloadable CSV or JSON reports (`format=csv|json`, `report_type`, `module`, `from`, `to`) carrying dataset provenance and `is_mock` flags.
- **`GET /api/v1/ml/health/`**: Reports loaded `ModelVersion` statuses across the 4 modules (`loaded` vs. `mock_fallback` vs. `unavailable`).
