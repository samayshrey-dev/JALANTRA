# JALNETRA — Verified Chennai Data Sources Inventory & Module Feasibility (Phase 4)

> **Study Area**: Chennai, Tamil Nadu, India (Greater Chennai Corporation [GCC] geography, extensible to Chennai Metropolitan Area [CMA]).  
> **Verification Date**: `2026-12-08`  
> **Audit Rule**: Datasets are classified strictly from actual HTTP header, API response, schema, and sample-row inspections — never from webpage mentions alone.  
> **Status Definitions**:
> - **VERIFIED**: Source endpoint and actual payload (format, schema, sample records, geometry/coordinates, licence) directly inspected.
> - **PARTIALLY VERIFIED**: Source exists and publisher/portal was reached, but direct bulk/programmatic access, completeness, or metadata remains uncertain or gated.
> - **UNAVAILABLE**: No usable public/machine-readable dataset located.

---

## 1. Spatial Reference & CRS Verification Summary

Direct inspection of verified Chennai municipal GeoJSON geometries yields the following spatial bounds:
- **GCC Wards (`200` / `201` features)**: `80.1402°E – 80.3312°E`, `12.8520°N – 13.2352°N`
- **Chennai Metropolitan Area (`CMA`)**: `80.0039°E – 80.3453°E`, `12.8515°N – 13.2924°N`
- **Exchange & PostGIS Storage CRS**: **`EPSG:4326` (WGS 84)** (GeoJSON `urn:ogc:def:crs:OGC:1.3:CRS84` aligns directly with `EPSG:4326` longitude/latitude order).
- **Verified Local Projected CRS for Chennai**: **`EPSG:32644` (WGS 84 / UTM Zone 44N)** — Chennai's `80.00°E–80.35°E` longitude band lies centered in UTM Zone 44N (`78°E–84°E`, central meridian `81°E`), making `EPSG:32644` suitable for metric area (`km²`), drain length (`m`), and buffer calculations during Step 3 GIS processing.

---

## 2. Dataset Inventory Across All 8 Categories

### Category 1: Chennai Administrative Boundaries & Ward Polygons

#### 1.1 DataMeet Chennai Spatial Boundaries (`Zones.geojson`, `Wards.geojson`, `CMA.geojson`)
- **Status**: **VERIFIED**
- **Original Publisher**: Transparent Chennai / Greater Chennai Corporation (GCC), compiled by DataMeet
- **Direct Source URLs**:
  - Zones (`201 KB`): `https://raw.githubusercontent.com/datameet/Municipal_Spatial_Data/master/Chennai/Zones.geojson`
  - Wards (`608 KB`): `https://raw.githubusercontent.com/datameet/Municipal_Spatial_Data/master/Chennai/Wards.geojson`
  - CMA (`42 KB`): `https://raw.githubusercontent.com/datameet/Municipal_Spatial_Data/master/Chennai/CMA.geojson`
- **Date / Observation Period**: Pre-2022 GCC delimitation (`Wards-2008.geojson` also present)
- **Geographic Coverage**: Greater Chennai Corporation (15 Zones + St. Thomas Mount cantonment enclave = 16 polygons; 200 Wards + St. Thomas Mount = 201 polygons) and Chennai Metropolitan Area
- **Spatial Resolution**: Administrative Zone, Ward, and Metropolitan Area (`MultiPolygon` / `Polygon`)
- **CRS**: `urn:ogc:def:crs:OGC:1.3:CRS84` (`EPSG:4326` compatible); `0` invalid GEOS geometries observed
- **Measurement Units**: Map units in degrees; `Wards.geojson` attributes include `AREA`, `PERIMETER`
- **File Format / API**: GeoJSON (static files via GitHub Raw)
- **Licence & Reuse Conditions**: `Creative Commons Attribution-ShareAlike 2.5 India (CC-BY-SA-2.5-IN)` (documented in `Chennai/Readme.md`)
- **Downloadable**: Yes — direct HTTP `200`
- **Appropriate for Analysis**: Yes, for baseline Zone/CMA structure; **requires care** for Ward numbering vs post-2022 ward updates
- **Limitations & Missing Fields**: Pre-2022 delimitation; includes `St. Thomas Mount` (`Zone_No: '-'`), making 16 zone polygons and 201 ward features; lacks population attributes and official 2022 ward numbering reconciliation.

#### 1.2 Neer Vazhvu GCC Wards 2022 (`chennai-wards-2022.geojson`)
- **Status**: **VERIFIED**
- **Original Publisher**: Greater Chennai Corporation / OpenCity Chennai (standardized in `SundareshPrasanna/neer-vazhvu`)
- **Direct Source URL**: `https://raw.githubusercontent.com/SundareshPrasanna/neer-vazhvu/main/public/geojson/chennai-wards-2022.geojson` (`~2.18 MB`)
- **Date / Observation Period**: 2022 GCC Ward Delimitation
- **Geographic Coverage**: 200 GCC Wards across 15 Zones (`Zone I` Thiruvottiyur through `Zone XV` Sholinganallur)
- **Spatial Resolution**: Ward (`Polygon` / `MultiPolygon`, 200 features inspected)
- **CRS**: `EPSG:4326` (WGS 84)
- **Measurement Units**: Properties `area_sqm` ($\text{m}^2$), `perimeter_m` ($\text{m}$), `ward_number`, `Zone_No`, `Zone_Name`, `gcc_objectid`
- **File Format / API**: GeoJSON (static file via GitHub Raw)
- **Licence & Reuse Conditions**: Upstream OpenCity/GCC public boundary data; carry-through licence notices tracked in repo `DATA-LICENSE.md` (`ShareAlike`/attribution check per NVDM envelope)
- **Downloadable**: Yes — direct HTTP `200`
- **Appropriate for Analysis**: **Yes — Recommended primary Ward & Zone hierarchy** for JALNETRA Phase 4
- **Limitations & Missing Fields**: No built-in census population per 2022 ward boundary (Chennai ward populations come from Census 2011 or aggregated totals).

---

### Category 2: Groundwater Levels & Historical Observations

#### 2.1 NWIC Ground Water Level Manual Monthly — Tamil Nadu SW GW (`1970–2026`)
- **Status**: **VERIFIED**
- **Original Publisher**: Tamil Nadu Surface & Ground Water Data Centre (`Tamil Nadu SW GW` / `Tamil Nadu GW SF`), published via National Water Informatics Centre (NWIC)
- **Direct Source URL**: `https://nwdp.nwic.gov.in/dataset/36e370ff-c31e-4190-a727-0e976674138f/resource/f3105f1c-6770-4846-9a86-98da1c1a29d0/download/ground_water_level_man_tamilnadu_sf_1970_2026.csv` (`286.48 MB` full-state CSV; supports HTTP `Range` streaming)
- **Date / Observation Period**: `1970 – 2026` (inspected real Chennai sample row dated `03-08-2011`, station `TNGWOB10001` Alandur)
- **Geographic Coverage**: All Tamil Nadu districts including **Chennai**
- **Spatial Resolution**: Monitoring station (`Station Code`, `Latitude`, `Longitude` verified in decimal degrees)
- **CRS**: Coordinates in WGS 84 (`EPSG:4326` inferred from `13.0046, 80.20229`)
- **Measurement Units**: `Ground Water Level` (`m bgl` — metres below ground level), `Well Depth` (`m`), `Aquifer Type`, `Major Aquifer`
- **File Format / API**: CSV (CKAN resource on `nwdp.nwic.gov.in`)
- **Licence & Reuse Conditions**: CKAN metadata reports `other-nc` (**Non-Commercial only**)
- **Downloadable**: Yes — direct HTTP `200`/`206` (large full-state file; filter strictly to Chennai rows during acquisition)
- **Appropriate for Analysis**: **Yes — Primary multi-decade station groundwater dataset** for JALNETRA (academic minor project — non-commercial `other-nc` compatible, must retain citation & NC flag)
- **Limitations & Missing Fields**: `286 MB` statewide download requires streaming/district filtering; does not contain pumping/extraction rate (`extraction_rate_mld`).

#### 2.2 NWIC Ground Water Level Manual Quarterly — CGWB Tamil Nadu (`1991–2025`)
- **Status**: **VERIFIED**
- **Original Publisher**: Central Ground Water Board (CGWB), Ministry of Jal Shakti (via NWIC)
- **Direct Source URLs**:
  - 2021–2025 (`1.70 MB`): `https://nwdp.nwic.gov.in/dataset/956add67-cba9-41a5-9d5c-96d73db44aef/resource/21cfbb8e-ac1b-4837-a463-317c05fb6f1b/download/gwl_manual_quarterly_cgwb_tn_2021_2025.csv`
  - 1991–2020 (`9.22 MB`): `https://nwdp.nwic.gov.in/dataset/956add67-cba9-41a5-9d5c-96d73db44aef/resource/528b106b-664a-4736-accc-72bbb808b74d/download/gwl_manual_quarterly_cgwb_tn_1991_2020.csv`
- **Date / Observation Period**: `1991 – 2025` (verified `181` Chennai district rows inside 2021–2025 CSV, e.g. `ADAYAR_1` `30-05-2024`: `3.56 m`)
- **Geographic Coverage**: Tamil Nadu; **181 Chennai rows** verified in `2021–2025` file
- **Spatial Resolution**: Station (`Latitude`, `Longitude`, `RL_MSL`)
- **CRS**: WGS 84 (`EPSG:4326` point coordinates `13.0089, 80.2627`)
- **Measurement Units**: `Groundwater Level Quarterly Manual (meter)` (`m bgl`), `RL_MSL` (`m`)
- **File Format / API**: CSV
- **Licence & Reuse Conditions**: `other-open` (Government Open Data on NWIC CKAN)
- **Downloadable**: Yes — direct HTTP `200` (compact `1.7 MB` + `9.2 MB`)
- **Appropriate for Analysis**: **Yes — Compact, official open-licence station time series** with pre/post-monsoon seasonal cadence
- **Limitations & Missing Fields**: Quarterly frequency (`4` readings/year per station); `2026–2030` resource (`243 bytes`) is essentially empty placeholder; missing well depth/aquifer metadata in CSV header compared to TN SW GW file; lacks pumping extraction rate.

#### 2.3 NWIC Ground Water Level Telemetry Six-Hourly — CGWB Tamil Nadu (`2021–2026+`)
- **Status**: **VERIFIED** *(Resource & schema metadata verified; full Chennai row extraction deferred to Step 3 due to `330 MB` file size)*
- **Original Publisher**: Central Ground Water Board (CGWB) via NWIC
- **Direct Source URL**: `https://nwdp.nwic.gov.in/dataset/3782ba15-9b12-46a8-ae44-410b1f84020e/resource/e68634e0-07e7-4f64-9c08-0808dba2c445/download/gwl_tel_6_hourly_cgwb_tn_2021_2025.csv` (`330.3 MB`; also `2026–2030` `103.95 MB`)
- **Licence**: `other-open`
- **Limitations**: DWLR telemetry sensors require flat-line/stuck-sensor filtering (`< 1 cm` median daily variance over long windows, documented by Neer Vazhvu audit); confined vs unconfined piezometer depth must be checked before mixing with shallow dug-well levels.

#### 2.4 OpenCity Chennai Ward-Wise Groundwater Levels (CMWSSB)
- **Status**: **PARTIALLY VERIFIED**
- **Original Publisher**: CMWSSB (republished via OpenCity)
- **Direct Source URL**: `https://data.opencity.in/dataset/chennai-ward-wise-groundwater-levels`
- **Date / Observation Period**: Monthly `2021 – 2024` (lags 3–6+ months per Neer Vazhvu documentation)
- **Geographic Coverage**: ~200 GCC wards
- **Spatial Resolution**: Ward
- **File Format**: CSV via OpenCity CKAN
- **Access Limitation**: Direct HTTP requests to `data.opencity.in` returned `HTTP 403 Forbidden` during automated verification, preventing payload inspection. Requires manual browser download or official CMWSSB release before classifying `VERIFIED`.

#### 2.5 Chennai Block-Wise Groundwater Resource Exploitation (`chennai-gwr-blocks.geojson`)
- **Status**: **VERIFIED**
- **Original Publisher**: CGWB / India-WRIS (mirrored in `neer-vazhvu`)
- **Direct Source URL**: `https://raw.githubusercontent.com/SundareshPrasanna/neer-vazhvu/main/public/geojson/chennai-gwr-blocks.geojson` (`870 KB`)
- **Date / Observation Period**: Periodic CGWB GWR Assessment (`2011–2024` reference)
- **Geographic Coverage**: 16 assessment blocks covering Chennai area (note: block polygons do **not** align cleanly with GCC ward polygons)
- **Spatial Resolution**: Block (`sgw_dev_pe` stage of groundwater development %, `na_gwa` net annual availability, `agwd_tot` total draft, `class`: Safe / Semi-Critical / Critical / Over-Exploited)
- **CRS**: `EPSG:4326`
- **Limitations**: Periodic (non-annual) block-level balance; extends across Chennai/peri-urban boundaries.

---

### Category 3: Rainfall & Meteorological Observations

#### 3.1 NWIC Rainfall Telemetry Hourly — Tamil Nadu SW GW (`2021–2025`)
- **Status**: **VERIFIED**
- **Original Publisher**: Tamil Nadu Surface & Ground Water Data Centre (`Tamil Nadu SW GW`), via NWIC
- **Direct Source URL**: `https://nwdp.nwic.gov.in/dataset/ef55862e-f828-4d22-bdf2-e034e3cfe24e/resource/51b0e617-02dc-4dd8-a6ce-fdce6c1731b9/download/rainfall_tel_hr_tamil_nadu_sw_gw_tn_2021_2025.csv` (`21.91 MB`)
- **Date / Observation Period**: `2021 – 2025` (hourly)
- **Geographic Coverage**: Tamil Nadu station network
- **Spatial Resolution**: Station (`Station`, `District`, `Latitude`, `Longitude`, `River`, `Basin`)
- **CRS**: WGS 84 (`EPSG:4326`)
- **Measurement Units**: `Telemetry Hourly Rainfall (mm)` (`mm/hr`)
- **Licence**: `other-open`
- **Downloadable**: Yes — direct HTTP `200`/`206`
- **Limitations**: Needs filtering to Chennai/Tiruvallur/Kancheepuram stations to inspect Chennai station density and telemetry uptime gaps.

#### 3.2 NWIC IMD District-Wise Daily Rainfall (`rainfall_districtwise_daily_imd.csv`)
- **Status**: **VERIFIED**
- **Original Publisher**: India Meteorological Department (IMD), hosted on NWIC
- **Direct Source URL**: `https://nwdp.nwic.gov.in/dataset/9380580f-9bf0-4708-9773-0cea3cbc595a/resource/8752174f-1d17-4aaf-8058-2eb396f50157/download/rainfall_districtwise_daily_imd.csv` (`13.08 MB`)
- **Spatial Resolution**: District (`Daily Actual`, `Daily Normal`, `Daily Departure Per`, `Weekly Actual`, `Monthly Actual`)
- **Measurement Units**: Rainfall (`mm`), Departure (`%`)
- **Licence**: Unspecified in CKAN metadata (`lic: ""`); official IMD public dataset
- **Limitations**: District-level aggregation (`Chennai` district as one unit — **cannot** be treated as ward-level rainfall).

#### 3.3 Open-Meteo Historical Archive API (Reanalysis ERA5 Supplementary)
- **Status**: **VERIFIED**
- **Original Publisher**: Open-Meteo (ECMWF ERA5 reanalysis + forecast blend)
- **Direct Source URL**: `https://archive-api.open-meteo.com/v1/archive` (inspected HTTP `200` for Chennai `13.0827, 80.2707`)
- **Date / Observation Period**: `1940 – present` (daily/hourly)
- **Spatial Resolution**: Gridded reanalysis point (`~0.1°–0.25°` ERA5 cell — city-level context, not point rain-gauge measurement)
- **Measurement Units**: `precipitation_sum` (`mm`), `temperature_2m_mean` (`°C`), `et0_fao_evapotranspiration` (`mm`)
- **Licence**: Open-Meteo free non-commercial API (`CC BY 4.0`)
- **Limitations**: Modelled reanalysis, not direct IMD ground rain-gauge telemetry; single point/coarse grid cannot differentiate intra-city ward storms.

#### 3.4 IMD Chennai RMC Departmental Observatories (`mausam.imd.gov.in`) & `imdlib`
- **Status**: **PARTIALLY VERIFIED**
- **Original Publisher**: India Meteorological Department (IMD)
- **Limitations**: Official RMC Chennai summaries (Nungambakkam, Meenambakkam, Taramani, Puzhal) are HTML/PDF bulletins without stable unauthenticated JSON APIs; `imdlib` downloads `.grd` at `0.25°` (`~27 km`) resolution (approx. 1–2 grid cells over Chennai).

---

### Category 4: Water Supply & Demand

#### 4.1 CMWSSB Live Daily Lake / Reservoir Storage Bulletin
- **Status**: **VERIFIED**
- **Original Publisher**: Chennai Metropolitan Water Supply and Sewerage Board (CMWSSB)
- **Direct Source URL**: `https://cmwssb.tn.gov.in/lake-level`
- **Date / Observation Period**: Live daily updates (inspected table dated `07/12/2026` returning HTTP `200`)
- **Geographic Coverage**: 6 major supply reservoirs serving Chennai (`POONDI`, `CHOLAVARAM`, `PUZHAL`, `KANNANKOTTAI THERVOY KANDIGAI`, `CHEMBARAMBAKKAM`, `VEERANAM`)
- **Spatial Resolution**: City / Reservoir-source level (NOT ward-level water distribution delivery)
- **CRS**: Reservoir point locations (`13.08°N` region); no geometry in HTML table
- **Measurement Units**: `Full Tank Level (ft.)`, `Full Capacity (mcft)`, `Level (ft)`, `Storage (mcft)`, `Storage Level (%)`, `Inflow (cusecs)`, `Outflow (cusecs)`, `Rainfall (mm)`
- **File Format / API**: HTML `<table>` (parseable via BeautifulSoup/lxml; no official JSON API)
- **Licence & Reuse Conditions**: Public government utility bulletin (cite CMWSSB)
- **Downloadable**: Yes (HTML scrape)
- **Appropriate for Analysis**: **Yes for city-wide reservoir availability**, but **insufficient alone for ward-level scarcity**
- **Limitations & Missing Fields**: **Major data gap** — shows reservoir storage (`mcft`) and bulk reservoir outflow (`cusecs`), NOT actual ward-by-ward household piped supply (`MLD`), non-revenue water/leakage, tanker deliveries, or ward-level consumer demand. Note also CMWSSB HTML layout can change without notice.

#### 4.2 Chennai Supply Mix & Demand Context (`chennai-supply-overview.json`)
- **Status**: **VERIFIED**
- **Original Publisher**: Compiled from **ADB CCRWSSP IEE (March 2026, Project 59311-001)**, **JICA Desalination Survey (2017)**, **CMWSSB WTP pages**, and **TN MAWS Policy Notes** (packaged in `neer-vazhvu`)
- **Direct Source URL**: `https://raw.githubusercontent.com/SundareshPrasanna/neer-vazhvu/main/public/data/chennai-supply-overview.json` (`15.7 KB`)
- **Spatial Resolution**: Treatment Plant / Desalination Plant command zones (`1,687 MLD` capacity breakdown across Kilpauk, Puzhal, Surapet, Chembarambakkam, Vadakuthu, Minjur DSP, Nemmeli DSP I & II) + Citywide demand projections (`1,230 MLD` 2027, `1,496 MLD` 2042, `1,766 MLD` 2057)
- **Limitations**: Static planning figures (not time-series operational flow logs); **no measured zone/ward time-series demand dataset exists publicly** for Chennai.

#### 4.3 OpenCity Chennai Lake Levels Since 2003
- **Status**: **PARTIALLY VERIFIED**
- **Direct Source URL**: `https://data.opencity.in/dataset/chennai-lake-levels-since-2003`
- **Limitations**: Direct programmatic fetch blocked (`HTTP 403 Forbidden`); requires manual browser verification if historical daily backfill (`2003–2024`) is needed beyond CMWSSB's daily bulletin.

---

### Category 5: Drainage Networks & Water Bodies

#### 5.1 GCC 2023 Storm-Water Drain (SWD) Survey (`chennai-drainage.geojson`)
- **Status**: **VERIFIED**
- **Original Publisher**: Greater Chennai Corporation (GCC), via OpenCity (`converted GeoJSON in neer-vazhvu`)
- **Direct Source URL**: `https://raw.githubusercontent.com/SundareshPrasanna/neer-vazhvu/main/public/geojson/chennai-drainage.geojson` (`4.48 MB`)
- **Upstream OpenCity Page**: `https://data.opencity.in/dataset/chennai-stormwater-drain-swd-maps` (`403` to automated access)
- **Date / Observation Period**: 2023 GCC SWD survey (`GeoJSON` generated `2026-03-27`)
- **Geographic Coverage**: 197 GCC wards (`10,308` drain segments)
- **Spatial Resolution**: Street / Drain segment (`LineString`)
- **CRS**: `EPSG:4326`
- **Measurement Units**: Nominal design `depth` (`m`), `width` (`m`), `length` (`m`), `condition` (`Good`/`Bad`), `ward`, `zone`, `drain_type`
- **Licence**: Public Domain per OpenCity CKAN metadata (cite GCC & OpenCity)
- **Downloadable**: Yes via GitHub Raw (`4.48 MB`)
- **Limitations**: Reflects 2023 survey snapshot (not post-2023/2025 upgrades); nominal design dimensions, not real-time flow gauge capacity; misses 3 wards.

#### 5.2 Chennai Current & Lost Water Bodies + Rivers (`chennai-water-bodies-current.geojson`, `chennai-rivers.geojson`)
- **Status**: **VERIFIED** *(with Census/OSM caveats)*
- **Original Publisher**: OpenStreetMap contributors + First Census of Water Bodies (`data.gov.in`) + TNSWA Ramsar boundary (via `neer-vazhvu`)
- **Direct Source URLs**:
  - `https://raw.githubusercontent.com/SundareshPrasanna/neer-vazhvu/main/public/geojson/chennai-water-bodies-current.geojson` (`1.92 MB`)
  - `https://raw.githubusercontent.com/SundareshPrasanna/neer-vazhvu/main/public/geojson/chennai-rivers.geojson` (`169 KB`)
- **Coverage**: `1,635` water-body polygons + 4 major Chennai river systems (Cooum, Adyar, Buckingham Canal, Kosasthalaiyar)
- **Licence**: `ODbL-1.0` (OpenStreetMap)
- **Limitations**: Overpass API direct queries timed out (`500`/`ReadTimeout`) during our live probe, making the static verified GeoJSON snapshot preferable; OSM coverage of unnamed small urban tanks varies and ~1,360 polygons lack official names.

---

### Category 6: Elevation & Terrain

#### 6.1 Copernicus DEM GLO-30 (`cop-dem-glo-30` via Microsoft Planetary Computer STAC)
- **Status**: **VERIFIED**
- **Original Publisher**: European Space Agency (ESA) / Copernicus Programme (DLR & Airbus), hosted on Planetary Computer
- **Direct Source URL**: `https://planetarycomputer.microsoft.com/api/stac/v1/collections/cop-dem-glo-30`
- **Inspected Tiles Covering Chennai (`bbox=[80.1, 12.85, 80.35, 13.25]`)**:
  - `Copernicus_DSM_COG_10_N13_00_E080_00_DEM` (`gsd: 30 m`)
  - `Copernicus_DSM_COG_10_N12_00_E080_00_DEM` (`gsd: 30 m`)
- **CRS & Format**: Cloud-Optimized GeoTIFF (`Float32`, metres above EGM2008 geoid), `EPSG:4326` grid
- **Licence**: Copernicus WorldDEM-30 Free Licence (requires DLR & Airbus attribution)
- **Limitations**: GLO-30 is a **Digital Surface Model (DSM)** — includes rooftops and tree canopy heights, which overestimate bare-earth terrain elevation in dense Chennai neighborhoods and distort slope/flow-accumulation modeling.

#### 6.2 FABDEM v1-2 Derived Elevation Bands (`elevation-bands-chennai.geojson`)
- **Status**: **VERIFIED**
- **Original Publisher**: University of Bristol (Hawker et al. — FABDEM v1-2 30m Bare-Earth DEM derived from Copernicus GLO-30) via `neer-vazhvu`
- **Direct Source URL**: `https://raw.githubusercontent.com/SundareshPrasanna/neer-vazhvu/main/public/data/elevation-bands-chennai.geojson` (`2.23 MB`)
- **Spatial Resolution**: 30 m DEM binned into bare-earth elevation bands
- **CRS**: `EPSG:4326`
- **Measurement Units**: Elevation bands (`metres` above sea level)
- **Licence**: **`CC BY-NC-SA 4.0`** (Non-Commercial + ShareAlike, plus mandatory DLR/Airbus attribution)
- **Limitations**: Pre-binned contour bands (`2.23 MB`), not continuous raw raster DEM pixels (so slope/flow direction must either derive from GLO-30/FABDEM raw GeoTIFFs or use precomputed bare-earth elevation bands carefully).

#### 6.3 NRSC Bhuvan CartoDEM (30m)
- **Status**: **PARTIALLY VERIFIED**
- **Original Publisher**: National Remote Sensing Centre (NRSC / ISRO), Bhoonidhi Portal (`https://bhoonidhi.nrsc.gov.in/`)
- **Limitations**: Requires authenticated user login + interactive portal tile checkout; no unauthenticated machine API.

---

### Category 7: Historical Flood Extent & Flood Susceptibility Evidence

#### 7.1 CFLOWS 1.0 Flood Hazard Zones (`chennai-flood-hazard-zones.geojson`) & Return Periods (`chennai-flood-return-periods.geojson`)
- **Status**: **VERIFIED**
- **Original Publisher**: NCCR / Ministry of Earth Sciences (MoES) / IIT Bombay, IIT Madras, IISc, Anna University (`CFLOWS 1.0`, Nov 2019), via OpenCity & `neer-vazhvu`
- **Direct Source URLs**:
  - `https://raw.githubusercontent.com/SundareshPrasanna/neer-vazhvu/main/public/geojson/chennai-flood-hazard-zones.geojson` (`4.08 MB`, `15,524` polygons inspected)
  - `https://raw.githubusercontent.com/SundareshPrasanna/neer-vazhvu/main/public/geojson/chennai-flood-return-periods.geojson` (`1.23 MB`, `5/10/25/50/100/200-yr` scenarios)
- **Date / Observation Period**: **2019 CFLOWS 1.0 model baseline** (Nov 2025 OpenCity timestamps are re-uploads, not new model runs)
- **Spatial Resolution**: Sub-ward hydrological hazard polygons (`category`: `very_low`, `low`, `moderate`, `high`, `very_high`, `area`)
- **CRS**: `EPSG:4326`
- **Downloadable**: Yes via GitHub Raw (`403` on OpenCity source page directly)
- **Limitations**: **Planning-grade static 2019 hydrodynamic output**, NOT observed 2023/2025 flooding and NOT real-time flood forecasting; omits drainage works built after 2019; polygons lack neighborhood names.

#### 7.2 GCC 2015 Flood Hotspots (`chennai-flood-2015-hotspots.geojson`) & 2020 Cyclone Nivar Hotspots (`chennai-flood-2020-hotspots.geojson`)
- **Status**: **VERIFIED**
- **Original Publisher**: Greater Chennai Corporation (GCC), via OpenCity & `neer-vazhvu`
- **Direct Source URLs**:
  - `https://raw.githubusercontent.com/SundareshPrasanna/neer-vazhvu/main/public/geojson/chennai-flood-2015-hotspots.geojson` (`139 KB`, **327 point features** inspected)
  - `https://raw.githubusercontent.com/SundareshPrasanna/neer-vazhvu/main/public/geojson/chennai-flood-2020-hotspots.geojson` (`19 KB`, 53 points)
- **Fields Verified**: `location`, `inundation_level`, `vulnerability` (`Low`/`High`/`Very High`), `inundation_ft` (`<2ft`, `3to5ft`, `>5ft`), `zone`, `ward`, `latitude`, `longitude`
- **CRS**: `EPSG:4326`
- **Limitations**: Event-specific point observations (`2015` & `2020`), NOT city-wide continuous flood depth grids; newer 2023 Cyclone Michaung / 2025 RTFF GIS layers from TNSDMA (`chennaifloodmonitor.tn.gov.in`) and JICA Master Plan are **NOT publicly downloadable as GIS vectors**.

#### 7.3 NRSC Bhuvan Flood Inundation Layers & OSM Impervious Land Use
- **Status**: **PARTIALLY VERIFIED** (Bhuvan disaster viewer `bhuvan-app1.nrsc.gov.in/disaster/disaster.php` publishes visual satellite flood footprints for Cyclone Michaung 2023 / 2015/2021 floods, but lacks verified direct public vector download APIs; WorldCover/Dynamic World impervious cover requires Google Earth Engine auth).

---

### Category 8: Water-Quality Observations & Laboratory Measurements

#### 8.1 NWIC Tamil Nadu SW GW Groundwater Quality — Manual Half-Yearly (`1972–2025`)
- **Status**: **VERIFIED**
- **Original Publisher**: Tamil Nadu Surface & Ground Water Data Centre (`Tamil Nadu SW GW`), via NWIC
- **Direct Source URL**: `https://nwdp.nwic.gov.in/dataset/ec277fd5-25d3-418e-90b2-5939691cbc22/resource/b8a99f60-4910-46a3-9907-fe5ab4305a38/download/ground_water_quality_manual_half_yearly_1972_2025.csv` (`20.08 MB`)
- **Date / Observation Period**: `1972 – 2025` (verified Chennai station rows `Rayapuram_1`, `Arumbakkam_1`, `Ayanavaram` from `07-01-2015`)
- **Geographic Coverage**: Tamil Nadu including verified **Chennai** stations (`TNGWOB10702`, `TNGWOB10100`, `TNGWOB10101`, etc.)
- **Spatial Resolution**: Borewell/Station (`Latitude`, `Longitude`)
- **CRS**: WGS 84 (`EPSG:4326`)
- **Measurement Units**: `EC` (`µS/cm`), `pH`, `TDS` (`mg/L`), `Nitrate (NO3)` (`mg/L`), `Total Hardness` (`mg/L`), `Calcium`, `Chloride`, `Magnesium`, `Sodium`, `Sulphate`, `Fluoride` (`mg/L`), `SAR`
- **Licence**: `other-nc` (Non-Commercial only)
- **Downloadable**: Yes — direct HTTP `200`/`206`
- **Appropriate for Analysis**: **Yes — Strongest groundwater chemical dataset** for Chennai stations (`lab` physicochemical indicators)
- **Limitations & Missing Fields**: Half-yearly frequency only (2 samples/year); lacks microbiological (`Fecal Coliform`), `Turbidity (NTU)`, `Dissolved Oxygen (mg/L)`, and heavy metals (`As`, `Pb`, `Cd`, `Hg`); `lab_verified` accreditation certificate number is not in CSV columns (agency lab dataset from TN SW GW).

#### 8.2 NWIC CPCB Surface Water Quality — Tamil Nadu (`2021–2025` & `1961–2020`)
- **Status**: **VERIFIED** *(with major missing-value caveat)*
- **Original Publisher**: Central Pollution Control Board (CPCB — NWMP), via NWIC
- **Direct Source URLs**:
  - Physical (`66 KB`): `https://nwdp.nwic.gov.in/dataset/c547abaa-fbdc-4f46-b152-dc023be0c75c/resource/d44ae053-9b0f-420b-8851-f9ad67f1b0b5/download/swq_physical_parameter_manual_cpcb_tn_2021_2025.csv`
  - Chemical (`231 KB`): `https://nwdp.nwic.gov.in/dataset/d54d7702-d21f-408f-8dc0-2665bde47201/resource/acc41e2e-3da2-43d2-8e6a-0081cc64392a/download/swq_chemical_parameter_manual_cpcb_tn_2021_2025.csv`
  - Biological (`142 KB`): `https://nwdp.nwic.gov.in/dataset/e97bcc1b-895e-4eb9-a826-09d52f7b5ca0/resource/38d272b1-9f88-41d7-ac60-843bf0b447aa/download/swq_biological_parameter_manual_cpcb_tn_2021_2025.csv`
- **Coverage Inspected**: **69 physical rows** and **174 chemical / 174 biological rows** matching Chennai/Adyar/Cooum (e.g., `CHENNAI-1 NESAPAKKAM (ZONE-IV)` `13.0358, 80.1933`)
- **Licence**: `other-open`
- **Critical Limitation**: Inspected sample row `#315`/`#314` (`20-01-2021`) contained empty quoted values `""` across chemical/biological/physical columns! Actual non-null row density across the `174` Chennai rows must be audited during Step 3 before deciding if CPCB NWMP CSVs support modeling or only sparse station display.

#### 8.3 CPCB Annual NWMP PDFs (`cpcb.gov.in/nwmp-data`) & TNPCB Reports
- **Status**: **PARTIALLY VERIFIED**
- **Limitations**: CPCB's `nwmp-data` page serves annual PDFs rather than structured APIs (approx. 10 Chennai river reach stations Cooum/Adyar/Buckingham/Kosasthalaiyar with snapped coordinates). TNPCB (`tnpcb.gov.in`) does not expose a searchable station-level public CSV/JSON API.

#### 8.4 Consumer Tap / Drinking-Water Supply Lab Dataset (CMWSSB)
- **Status**: **UNAVAILABLE**
- No open, downloadable, station- or ward-level public dataset of treated drinking-water / household tap contamination testing from CMWSSB was located. Therefore, JALNETRA must **never** claim tap water is potable/safe using surface-river or raw-groundwater datasets.

---

## 3. Concise Feasibility Report Across the Four Water Risk Modules

| Module | Authentic Chennai Data Available? | Realistic Geographic Resolution | Readiness for Phase 5 ML Modeling | Critical Data Gaps |
| :--- | :--- | :--- | :--- | :--- |
| **1. Groundwater Depletion** | **Yes — Strong** (`TN SW GW 1970–2026` monthly + `CGWB 1991–2025` quarterly + `2021–2026` 6-hr telemetry + `CGWB` 16 GWR blocks + IMD/NWIC rainfall) | **Station-level** (wells/piezometers) & **Block-level** (16 GWR blocks). *(Ward-level OpenCity CSV is blocked behind HTTP 403 automation limit.)* | **HIGH (Feasible)** — Sufficient long-horizon station depth (`m bgl`) paired with rainfall/seasonality. Must separate shallow unconfined dug wells from deep confined piezometers and detect stuck DWLRs. | No direct well pumping/extraction rate (`MLD`) time series per station; OpenCity ward monthly tables inaccessible via script (`403`). |
| **2. Water Scarcity** | **Partial — Macro Supply Only** (`CMWSSB` daily 6-reservoir storage/inflow/outflow + `ADB/MAWS` citywide WTP capacity `1,687 MLD` & projections + `Open-Meteo` ET₀/rain) | **City / Reservoir-level only** (6 lakes + 8 WTPs). **NOT Ward or Zone level.** | **LOW–MODERATE (Supply Forecasting Only, NOT Ward Scarcity)** — Can forecast city reservoir storage / days-of-supply under monsoon scenarios, **cannot** truthfully train a zone/ward supply-minus-demand deficit ML model without ward demand & pipe-flow logs. | **Zero public ward/zone metered supply (`MLD`), leakage, tanker volume, or daily consumption time series.** |
| **3. Urban Flood Susceptibility** | **Yes — Strong Spatial Baseline** (`GCC 2022` 200 wards + `GCC 2023` 10,308 SWD drains + `FABDEM/Copernicus 30m` terrain + `CFLOWS 2019` 15,524 hazard polygons + `2015/2020` 380 GCC hotspots) | **Sub-ward / Drain / Zone / Ward** (spatial overlay possible across 200 GCC wards via `EPSG:32644`). | **HIGH (Static/Scenario Susceptibility Mapping Only)** — Can build/validate spatial flood susceptibility models grounded on terrain, drain density/condition, and 2015/2020 observed hotspots + CFLOWS labels. Strictly **not** live real-time flood forecasting. | CFLOWS baseline dates to 2019; 2023 Cyclone Michaung / 2025 RTFF extents lack open vector downloads; drains lack hydraulic flow gauges; raw imperviousness layer needs GEE/ESA WorldCover extraction. |
| **4. Water Contamination** | **Partial — Groundwater Chemical + Sparse Surface** (`TN SW GW 1972–2025` half-yearly groundwater chemistry + `CPCB NWMP` TN physical/chemical/biological CSVs) | **Station-level only** (~dozens of groundwater & ~10 river stations across Chennai). **NOT Ward-level or tap-water coverage.** | **MODERATE (Station Indicator Risk / Anomaly Screening Only)** — Possible for historical groundwater TDS/Nitrate/EC exceedance modeling; **must verify non-null density in CPCB CSVs** first. Cannot generalize to unmonitored neighborhoods or tap potability. | Half-yearly groundwater cadence (`2x/yr`); CPCB CSVs contain many blank `""` parameter fields; groundwater chemistry lacks fecal coliform/DO; **no public drinking-water lab dataset exists**. |

---

## 4. Phase 4 Execution Summary (Steps 3–5 Completed)

All five data modules were executed in `gis_data/scripts/` with originals preserved unmodified in `gis_data/raw/` (`.gitignored`) and reproducible outputs + manifest records under `gis_data/processed/*.manifest.json`.

1. **CRS Configuration Verified**:
   - Exchange GeoJSON & API CRS: `EPSG:4326` (WGS 84)
   - Chennai Local Projected CRS: `EPSG:32644` (WGS 84 / UTM Zone 44N) — configured across `gis_data/scripts/`, `.env.example`, `backend/.env.example`, and `docker-compose.yml`.

2. **Verified PostGIS & Processed Outputs by Module**:
   - **01 — Administrative Boundaries** (`01_admin_boundaries.py`, `01_admin_boundaries.manifest.json`):
     - `chennai-wards-2022.geojson`: `200` GCC wards (`15` zones, `1` city record); computed metric area via `EPSG:32644` = `431.9666 sq km`; `0` invalid geometries repaired.
     - Audited pre-2022 DataMeet (`201` wards / `16` zones): confirmed the extra record is the `St. Thomas Mount` cantonment enclave (`Zone_No: '-'`, `Ward_No: 0`, `Zone_Name: 'St. Thomas Mount'`), which was intentionally excluded from the 2022 GCC hierarchy to prevent mixing incompatible delimitations.
   - **02 — Groundwater & Rainfall** (`02_groundwater_rainfall.py`, `02_groundwater_rainfall.manifest.json`):
     - `CGWB Manual Quarterly TN (1991–2025)` (`9,219,380 B` + `1,702,164 B`): `33` unique Chennai stations, `1,334` valid observations (`10` skipped invalid/blank rows). Kept at `station` spatial resolution.
     - `Chennai GWR Blocks` (`870,868 B`): `16` validated block polygons.
     - `NWIC IMD DistrictWise Daily` (`13,075,960 B`): `110` Chennai district daily records (`spatial_resolution='district'`).
     - `NWIC TN SW GW Telemetry Hourly (2021–2025)` (`21,912,881 B`): `3` Chennai telemetry stations aggregated to `1,053` daily rainfall records (`spatial_resolution='station'`).
   - **03 — Water Supply & Reservoirs** (`03_supply_reservoirs.py`, `03_supply_reservoirs.manifest.json`):
     - `CMWSSB Lake Level Snapshot` (`55,708 B`, observation date `2026-12-07`) + `chennai-supply-overview.json` (`15,716 B`): `6` major reservoirs parsed (`4,740.08 mcft` combined storage, `1,653.88 mld` reservoir outflow), `1,687.0 mld` WTP installed capacity, `1,230.0 mld` city demand benchmark. Strictly tagged `spatial_resolution='city'`.
   - **04 — Flooding, Drainage & Terrain** (`04_flood_drainage_terrain.py`, `04_flood_drainage_terrain.manifest.json`):
     - `chennai-drainage.geojson` (`4,482,748 B`): `10,308` valid SWD drain segments (`0` skipped).
     - `chennai-water-bodies-current.geojson` (`1,918,575 B`): `1,636` water-body polygons; `chennai-rivers.geojson` (`168,951 B`): `4` major rivers/canals.
     - `elevation-bands-chennai.geojson` (`2,228,334 B`, `7` valid FABDEM elevation band polygons), `chennai-flood-hazard-zones.geojson` (`4,078,956 B`, `15,524` CFLOWS hazard polygons), `2015` + `2020` hotspots (`138,807 B` + `19,393 B`, `380` total hotspot locations).
     - Area-weighted `EPSG:32644` ward & zone terrain/drainage/CFLOWS intersection populated `215` static susceptibility records (`200` wards + `15` zones). Strictly labeled **static susceptibility analysis, not real-time flood forecasting**.
   - **05 — Water-Quality Observations** (`05_water_quality.py`, `05_water_quality.manifest.json`):
     - `TN SW GW Ground Water Quality Half-Yearly (1972–2025)` (`20,084,260 B`): `61` Chennai groundwater stations, `2,138` historical chemical samples (`spatial_resolution='station'`).
     - `CPCB SWQ Physical/Chemical/Biological (2021–2025)` (`66,024 B` + `230,969 B` + `142,205 B`): `200` merged station timestamps, filtered via documented threshold (`>= 2` non-null core physical/chemical/biological parameters), retaining `169` valid samples (`31` sparse records excluded).
     - Total real `WaterQualityData` rows ingested: `2,307`. Strictly retains `is_potable: null` (never claims tap-water potability without laboratory compliance evidence).

3. **Real vs. Mock Isolation & Map Delivery (Steps 4–5)**:
   - Backend APIs (`/api/v1/locations/`, `/api/v1/groundwater/`, `/api/v1/scarcity/`, `/api/v1/flooding/`, `/api/v1/contamination/`, `/api/v1/analytics/risk-map/`) default to `is_mock=False` verified records and isolate seeded mock placeholder records unless `include_mock=true` is explicitly requested.
   - Frontend Leaflet map (`ChennaiRiskMap.jsx` + `mapService.js` + `RiskMapPage.jsx`) renders PostGIS GeoJSON layers (`groundwater`, `scarcity`, `flooding`, `contamination`, `hotspots`, `rivers`) with visible `VERIFIED GIS` vs. `DEMO MOCK` toggle, provenance footer (`source`, `date`, `spatial_resolution`, `Not live sensors`), and preserves existing mock fallback when offline.

4. **Remaining Data Gaps (Honest Scope Boundaries)**:
   - No open ward-level daily water consumption/leakage/tanker volume dataset exists; water scarcity stays strictly at city/6-reservoir macro resolution.
   - No open residential drinking-water lab dataset exists; contamination analysis remains limited to historical station chemical/biological indicator monitoring.
   - No open machine-readable 2023 Cyclone Michaung / 2025 RTFF flooded vector dataset exists; flood susceptibility uses 2019 CFLOWS + 2015/2020 hotspots + FABDEM elevation + 2023 GCC SWD drains.
