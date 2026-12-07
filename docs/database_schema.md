# JALNETRA — Database Architecture & Schema Specification (Phase 1)

## 1. Database Engine & Spatial Standards

- **RDBMS**: PostgreSQL with **PostGIS** spatial extension (`django.contrib.gis.db.backends.postgis`).
- **Storage & Exchange CRS**: **EPSG:4326 (WGS 84)** for all stored geometries (`PointField`, `MultiPolygonField`) and GeoJSON API outputs.
- **Metric Projections**: Local projected CRS is NOT hardcoded globally. For **Chennai, Tamil Nadu, India**, the candidate metric CRS (e.g., for area/buffer computation) will be configured per study city after inspecting verified GCC/GIS source datasets in Phase 4.
- **Core Design Principles**:
  1. **Strict Separation**: Historical/observed measurements (`EnvironmentalData`, `GroundwaterData`, `WaterQualityData`) are completely separate tables from ML outputs (`Prediction`).
  2. **Dataset Provenance**: Every dataset and observation records `source`, `date`, `spatial_resolution`, `licence`, and `is_mock`.
  3. **No Unsupported Confidence**: `Prediction.confidence_score` is nullable (`NULL` by default) and is populated ONLY when the trained model produces a validated confidence estimate.
  4. **Multi-City Support with Chennai Default**: `Location` supports `city`, `district`, `zone`, `ward`, and `station` hierarchy, defaulting to **Chennai** (`Greater Chennai Corporation`) while extensible to other cities.

---

## 2. Entity-Relationship Overview

```text
DatasetSource (provenance registry)
   ▲
   │ referenced by measurements
   │
Location (self-referencing: City -> Zone -> Ward / Station / District)
   ├──< EnvironmentalData   (historical supply, demand, rainfall, terrain)
   ├──< GroundwaterData     (historical depth in m bgl)
   ├──< WaterQualityData    (historical lab/sensor parameters + lab_verified)
   ├──< Prediction          (ML inference outputs; linked to ModelVersion & User)
   └──< Alert               (threshold/prediction alerts; linked to Prediction & User)

ModelVersion ──< Prediction
User         ──< Prediction (requested_by)
User         ──< Alert      (acknowledged_by)
```

---

## 3. Table Specifications

### 3.1 `users_user` (`User`)
Stores platform users and role-based permissions.

| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | Primary Key |
| `username` | `VARCHAR(150)` | Unique, Not Null |
| `email` | `VARCHAR(254)` | Unique, Not Null |
| `password` | `VARCHAR(128)` | Hashed password |
| `role` | `VARCHAR(20)` | Enum: `admin`, `analyst`, `viewer` |
| `organization` | `VARCHAR(150)` | Optional (e.g., academic/municipal team) |
| `is_active` | `BOOLEAN` | Default `true` |
| `created_at` | `TIMESTAMPTZ` | Auto-set on creation |

---

### 3.2 `locations_datasetsource` (`DatasetSource`)
Central provenance registry ensuring every dataset records its source, date, resolution, and licence.

| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | Primary Key |
| `name` | `VARCHAR(150)` | Not Null (e.g., `"GCC Ward Boundaries"`, `"CGWB Borewell Records"`) |
| `module` | `VARCHAR(30)` | Enum: `geography`, `groundwater`, `scarcity`, `flooding`, `contamination` |
| `source_organization` | `VARCHAR(200)` | Not Null (publisher/authority) |
| `source_url` | `URL` | Optional reference URL |
| `dataset_date` | `DATE` | Publication or snapshot date of the dataset |
| `spatial_resolution` | `VARCHAR(30)` | Enum: `city`, `district`, `zone`, `ward`, `station`, `grid` |
| `licence` | `VARCHAR(120)` | Not Null (e.g., `CC-BY-4.0`, `Government Open Data`, `Mock/Synthetic`) |
| `is_mock` | `BOOLEAN` | Not Null, default `false` |
| `notes` | `TEXT` | Optional caveats or coverage gaps |
| `created_at` | `TIMESTAMPTZ` | Auto-set on creation |

---

### 3.3 `locations_location` (`Location`)
Hierarchical spatial model supporting Chennai GCC (`City -> Zone -> Ward`), monitoring stations, districts, and future cities.

| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | Primary Key |
| `name` | `VARCHAR(150)` | Not Null (e.g., `"Chennai"`, `"Zone 09 - Teynampet"`, `"Ward 121"`) |
| `code` | `VARCHAR(64)` | Unique per `(city, location_type, code)` |
| `location_type` | `VARCHAR(20)` | Enum: `city`, `district`, `zone`, `ward`, `station` |
| `city` | `VARCHAR(100)` | Not Null, default `"Chennai"` |
| `state` | `VARCHAR(100)` | Not Null, default `"Tamil Nadu"` |
| `country` | `VARCHAR(100)` | Not Null, default `"India"` |
| `parent_id` | `UUID` | FK → `locations_location(id)`, Nullable (`ON DELETE PROTECT`) |
| `boundary` | `MultiPolygonField` | SRID `4326`, Nullable (populated only from verified GIS boundaries; never fabricated) |
| `centroid` | `PointField` | SRID `4326`, Nullable (derived from verified geometry or station coordinates) |
| `population` | `INTEGER` | Nullable, `>= 0` |
| `area_sq_km` | `DECIMAL(10, 4)` | Nullable, unit: $\text{km}^2$ |
| `elevation_m` | `DECIMAL(8, 2)` | Nullable, unit: `m` above MSL |
| `dataset_source_id` | `UUID` | FK → `locations_datasetsource(id)`, Nullable |
| `is_mock` | `BOOLEAN` | Not Null, default `false` |
| `created_at` | `TIMESTAMPTZ` | Auto-set |

**Constraints & Indexes**:
- GiST spatial indexes on `boundary` and `centroid`.
- B-tree composite index on `(city, location_type, code)`.

---

### 3.4 `analytics_environmentaldata` (`EnvironmentalData`)
Historical hydro-meteorological, terrain, and urban supply/demand observations.

| Column | Type | Unit | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | — | Primary Key |
| `location_id` | `UUID` | — | FK → `locations_location(id)`, Not Null |
| `dataset_source_id` | `UUID` | — | FK → `locations_datasetsource(id)`, Not Null |
| `recorded_at` | `TIMESTAMPTZ` | UTC ISO-8601 | Observation timestamp |
| `spatial_resolution` | `VARCHAR(30)` | — | Actual resolution of this observation (`ward`, `zone`, `district`, `station`) |
| `rainfall_mm` | `DECIMAL(8, 2)` | `mm` | Nullable, `>= 0` |
| `temperature_c` | `DECIMAL(5, 2)` | `°C` | Nullable |
| `humidity_pct` | `DECIMAL(5, 2)` | `%` | Nullable, `0..100` |
| `water_supply_mld` | `DECIMAL(10, 3)` | `MLD` | Nullable, `>= 0` |
| `water_demand_mld` | `DECIMAL(10, 3)` | `MLD` | Nullable, `>= 0` |
| `slope_deg` | `DECIMAL(5, 2)` | `degrees` | Nullable, `0..90` |
| `drainage_capacity_index` | `DECIMAL(4, 3)` | `0–1` | Nullable, `0..1` |
| `impervious_surface_pct` | `DECIMAL(5, 2)` | `%` | Nullable, `0..100` |
| `source_reference` | `VARCHAR(255)` | — | Specific station/bulletin/row ID |
| `is_mock` | `BOOLEAN` | — | Not Null, default `false` |
| `created_at` | `TIMESTAMPTZ` | — | Record ingestion timestamp |

**Index**: `(location_id, recorded_at DESC)`.

---

### 3.5 `groundwater_groundwaterdata` (`GroundwaterData`)
Historical groundwater depth and aquifer observations (never stores predicted values).

| Column | Type | Unit | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | — | Primary Key |
| `location_id` | `UUID` | — | FK → `locations_location(id)`, Not Null |
| `dataset_source_id` | `UUID` | — | FK → `locations_datasetsource(id)`, Not Null |
| `recorded_at` | `TIMESTAMPTZ` | UTC ISO-8601 | Measurement timestamp |
| `spatial_resolution` | `VARCHAR(30)` | — | e.g., `station`, `ward`, `zone` |
| `water_table_depth_m` | `DECIMAL(7, 3)` | `m bgl` | Meters below ground level, `>= 0` |
| `aquifer_type` | `VARCHAR(80)` | — | Nullable (e.g., `Alluvial`, `Crystalline`) |
| `extraction_rate_mld` | `DECIMAL(10, 3)` | `MLD` | Nullable, `>= 0` |
| `recharge_estimate_mm` | `DECIMAL(8, 2)` | `mm` | Nullable, `>= 0` |
| `source_reference` | `VARCHAR(255)` | — | Borewell/piezometer ID |
| `is_mock` | `BOOLEAN` | — | Not Null, default `false` |
| `created_at` | `TIMESTAMPTZ` | — | Record ingestion timestamp |

**Index**: `(location_id, recorded_at DESC)`.

---

### 3.6 `contamination_waterqualitydata` (`WaterQualityData`)
Historical water-quality measurements with explicit lab verification status.

| Column | Type | Unit | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | — | Primary Key |
| `location_id` | `UUID` | — | FK → `locations_location(id)`, Not Null |
| `dataset_source_id` | `UUID` | — | FK → `locations_datasetsource(id)`, Not Null |
| `sampled_at` | `TIMESTAMPTZ` | UTC ISO-8601 | Sample collection timestamp |
| `spatial_resolution` | `VARCHAR(30)` | — | Typically `station` or `ward` |
| `ph` | `DECIMAL(4, 2)` | `pH` | `0..14`, Nullable |
| `tds_mg_l` | `DECIMAL(9, 2)` | `mg/L` | `>= 0`, Nullable |
| `turbidity_ntu` | `DECIMAL(8, 2)` | `NTU` | `>= 0`, Nullable |
| `dissolved_oxygen_mg_l` | `DECIMAL(6, 2)` | `mg/L` | `>= 0`, Nullable |
| `nitrate_mg_l` | `DECIMAL(7, 2)` | `mg/L` | `>= 0`, Nullable |
| `fecal_coliform_cfu` | `DECIMAL(10, 2)` | `CFU/100mL` | `>= 0`, Nullable |
| `heavy_metals_detected` | `JSONB` | `mg/L` map | Nullable (e.g., `{"arsenic": 0.004}`) |
| `lab_verified` | `BOOLEAN` | — | Not Null, default `false` |
| `source_reference` | `VARCHAR(255)` | — | Lab/sensor sample ID |
| `is_mock` | `BOOLEAN` | — | Not Null, default `false` |
| `created_at` | `TIMESTAMPTZ` | — | Record ingestion timestamp |

**Index**: `(location_id, sampled_at DESC)`.

---

### 3.7 `ml_engine_modelversion` (`ModelVersion`)
Registry of ML models delivered by Member 1 and integrated into `ml_engine`.

| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | Primary Key |
| `module` | `VARCHAR(30)` | Enum: `groundwater`, `scarcity`, `flooding`, `contamination` |
| `version` | `VARCHAR(50)` | Unique together with `module` |
| `algorithm` | `VARCHAR(100)` | e.g., `RandomForestRegressor`, `XGBClassifier` |
| `supported_resolution` | `VARCHAR(30)` | Enum: `station`, `ward`, `zone`, `district`, `grid` |
| `supports_confidence` | `BOOLEAN` | Not Null, default `false` (true only if calibrated/validated) |
| `artifact_path` | `VARCHAR(255)` | Relative path inside `ML_MODELS_DIR` |
| `feature_schema` | `JSONB` | Expected input features and units |
| `evaluation_metrics` | `JSONB` | Validation metrics from Member 1 (RMSE, F1, ROC-AUC, etc.) |
| `is_active` | `BOOLEAN` | Default `false` |
| `trained_at` | `TIMESTAMPTZ` | Nullable |
| `registered_at` | `TIMESTAMPTZ` | Auto-set |

---

### 3.8 `ml_engine_prediction` (`Prediction`)
Stores all model outputs separately from historical observations, preserving full provenance.

| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | Primary Key |
| `module` | `VARCHAR(30)` | Enum: `groundwater`, `scarcity`, `flooding`, `contamination` |
| `location_id` | `UUID` | FK → `locations_location(id)`, Not Null |
| `model_version_id` | `UUID` | FK → `ml_engine_modelversion(id)`, Nullable (null only for mock adapter) |
| `requested_by_id` | `UUID` | FK → `users_user(id)`, Nullable |
| `analysis_resolution` | `VARCHAR(30)` | Actual granularity supported by inputs (`station`, `zone`, `ward`, `district`) |
| `input_snapshot` | `JSONB` | Exact feature dictionary + units passed to inference |
| `input_provenance` | `JSONB` | Source dataset IDs & observation timestamps used |
| `predicted_value` | `DECIMAL(12, 4)` | Nullable (e.g., predicted depth in `m bgl`) |
| `prediction_unit` | `VARCHAR(32)` | Explicit unit (`m_bgl`, `MLD`, `index_0_1`, `class`) |
| `risk_score` | `DECIMAL(5, 4)` | Normalized `0.0000` to `1.0000` |
| `risk_level` | `VARCHAR(20)` | Provisional display band: `low`, `moderate`, `high`, `critical` |
| `confidence_score` | `DECIMAL(5, 4)` | **Nullable** (`NULL` unless `ModelVersion.supports_confidence` is true and model returned a validated score) |
| `target_date` | `DATE` | Nullable |
| `horizon_days` | `INTEGER` | Nullable, `>= 0` |
| `is_mock` | `BOOLEAN` | Not Null, default `false` |
| `created_at` | `TIMESTAMPTZ` | Inference execution timestamp |

**Index**: `(module, location_id, created_at DESC)`.

---

### 3.9 `alerts_alert` (`Alert`)
Threshold or prediction alerts linked to a location and optional prediction.

| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | Primary Key |
| `module` | `VARCHAR(30)` | Enum: `groundwater`, `scarcity`, `flooding`, `contamination` |
| `location_id` | `UUID` | FK → `locations_location(id)`, Not Null |
| `prediction_id` | `UUID` | FK → `ml_engine_prediction(id)`, Nullable |
| `severity` | `VARCHAR(20)` | Enum: `info`, `warning`, `high`, `critical` |
| `title` | `VARCHAR(200)` | Not Null |
| `message` | `TEXT` | Not Null |
| `status` | `VARCHAR(20)` | Enum: `active`, `acknowledged`, `resolved` |
| `acknowledged_by_id` | `UUID` | FK → `users_user(id)`, Nullable |
| `acknowledged_at` | `TIMESTAMPTZ` | Nullable |
| `resolved_at` | `TIMESTAMPTZ` | Nullable |
| `is_mock` | `BOOLEAN` | Not Null, default `false` |
| `created_at` | `TIMESTAMPTZ` | Auto-set |

**Index**: `(status, severity, created_at DESC)`.
