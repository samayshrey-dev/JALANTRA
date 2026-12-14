"""Module 2: Verified Chennai Groundwater (CGWB Station Manual + GWR Blocks) & Rainfall (IMD + TN SW GW)."""
import csv
import datetime
import json
from collections import defaultdict
from decimal import Decimal

from common_gis import (
    CHENNAI_EXCHANGE_SRID,
    CHENNAI_PROJECTED_SRID,
    PROCESSED_DIR,
    RAW_DIR,
    download_raw_file,
    metric_area_sq_km,
    setup_django,
    validate_and_normalize_geometry,
    write_manifest,
)

CGWB_1991_2020_URL = (
    'https://nwdp.nwic.gov.in/dataset/956add67-cba9-41a5-9d5c-96d73db44aef/'
    'resource/528b106b-664a-4736-accc-72bbb808b74d/download/gwl_manual_quarterly_cgwb_tn_1991_2020.csv'
)
CGWB_2021_2025_URL = (
    'https://nwdp.nwic.gov.in/dataset/956add67-cba9-41a5-9d5c-96d73db44aef/'
    'resource/21cfbb8e-ac1b-4837-a463-317c05fb6f1b/download/gwl_manual_quarterly_cgwb_tn_2021_2025.csv'
)
GWR_BLOCKS_URL = (
    'https://raw.githubusercontent.com/SundareshPrasanna/neer-vazhvu/main/public/geojson/chennai-gwr-blocks.geojson'
)
IMD_DAILY_URL = (
    'https://nwdp.nwic.gov.in/dataset/9380580f-9bf0-4708-9773-0cea3cbc595a/'
    'resource/8752174f-1d17-4aaf-8058-2eb396f50157/download/rainfall_districtwise_daily_imd.csv'
)
TN_RAIN_TEL_URL = (
    'https://nwdp.nwic.gov.in/dataset/ef55862e-f828-4d22-bdf2-e034e3cfe24e/'
    'resource/51b0e617-02dc-4dd8-a6ce-fdce6c1731b9/download/rainfall_tel_hr_tamil_nadu_sw_gw_tn_2021_2025.csv'
)


def parse_dt(raw: str):
    raw = (raw or '').strip()
    for fmt in ('%d-%m-%Y %H:%M:%S', '%d-%m-%Y %H:%M', '%d-%m-%Y', '%Y-%m-%d %H:%M:%S', '%Y-%m-%d'):
        try:
            dt = datetime.datetime.strptime(raw, fmt)
            return dt.replace(tzinfo=datetime.timezone.utc)
        except ValueError:
            continue
    return None


def main():
    setup_django()
    from django.contrib.gis.geos import Point
    from django.db import transaction
    from apps.analytics.models import EnvironmentalData
    from apps.groundwater.models import GroundwaterData
    from apps.locations.models import DatasetSource, Location

    raw_meta = {
        'cgwb_1991_2020': download_raw_file(CGWB_1991_2020_URL, 'groundwater/gwl_manual_quarterly_cgwb_tn_1991_2020.csv'),
        'cgwb_2021_2025': download_raw_file(CGWB_2021_2025_URL, 'groundwater/gwl_manual_quarterly_cgwb_tn_2021_2025.csv'),
        'gwr_blocks': download_raw_file(GWR_BLOCKS_URL, 'groundwater/chennai-gwr-blocks.geojson'),
        'imd_daily': download_raw_file(IMD_DAILY_URL, 'rainfall/rainfall_districtwise_daily_imd.csv'),
        'tn_rain_telemetry': download_raw_file(TN_RAIN_TEL_URL, 'rainfall/rainfall_tel_hr_tn_2021_2025.csv'),
    }

    # 1. Process CGWB Manual Quarterly Groundwater (filter to Chennai District or bounding box)
    gw_rows = []
    skipped_gw = 0
    station_coords = {}
    for rel in ('groundwater/gwl_manual_quarterly_cgwb_tn_1991_2020.csv', 'groundwater/gwl_manual_quarterly_cgwb_tn_2021_2025.csv'):
        with (RAW_DIR / rel).open('r', encoding='utf-8-sig', errors='replace') as f:
            reader = csv.DictReader(f)
            for row in reader:
                dist = (row.get('District') or '').strip().lower()
                if dist != 'chennai':
                    continue
                val_raw = (row.get('Groundwater Level Quarterly Manual (meter)') or '').strip()
                dt = parse_dt(row.get('Data Acquisition Time', ''))
                try:
                    lat = float((row.get('Latitude') or '').strip())
                    lon = float((row.get('Longitude') or '').strip())
                    depth = float(val_raw)
                except ValueError:
                    skipped_gw += 1
                    continue
                if depth < 0 or not (12.6 <= lat <= 13.6 and 79.7 <= lon <= 80.6) or dt is None:
                    skipped_gw += 1
                    continue
                st_name = (row.get('Station') or '').strip()
                if not st_name:
                    skipped_gw += 1
                    continue
                station_coords[st_name] = (lat, lon)
                gw_rows.append(
                    {
                        'station': st_name,
                        'agency': (row.get('Agency') or 'CGWB').strip(),
                        'lat': lat,
                        'lon': lon,
                        'recorded_at': dt,
                        'depth_m': round(depth, 3),
                        'rl_msl': (row.get('RL_MSL') or '').strip(),
                    }
                )

    with (PROCESSED_DIR / 'chennai_cgwb_groundwater_station_series.csv').open('w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, fieldnames=['station', 'agency', 'lat', 'lon', 'recorded_at', 'depth_m', 'rl_msl'])
        w.writeheader()
        for r in gw_rows:
            w.writerow({**r, 'recorded_at': r['recorded_at'].isoformat()})

    # 2. Validate CGWB GWR Blocks (EPSG:4326 -> metric areas in EPSG:32644)
    with (RAW_DIR / 'groundwater/chennai-gwr-blocks.geojson').open('r', encoding='utf-8') as f:
        gwr_gj = json.load(f)
    gwr_valid_count = 0
    for feat in gwr_gj.get('features', []):
        g, _ = validate_and_normalize_geometry(feat['geometry'], force_multipolygon=True)
        feat['properties']['area_sq_km_32644'] = metric_area_sq_km(g)
        gwr_valid_count += 1
    with (PROCESSED_DIR / 'chennai_gwr_blocks_4326.geojson').open('w', encoding='utf-8') as f:
        json.dump(gwr_gj, f)

    # 3. Process IMD DistrictWise Daily Rainfall (Chennai district only, no interpolation)
    imd_chennai_rows = []
    with (RAW_DIR / 'rainfall/rainfall_districtwise_daily_imd.csv').open('r', encoding='utf-8-sig', errors='replace') as f:
        reader = csv.DictReader(f)
        for row in reader:
            dist = (row.get('District') or '').strip().lower()
            if 'chennai' not in dist:
                continue
            dt = parse_dt(row.get('Date', ''))
            raw_rain = (row.get('Daily Actual') or '').strip()
            try:
                rain_mm = float(raw_rain)
            except ValueError:
                continue
            if rain_mm < 0 or dt is None:
                continue
            imd_chennai_rows.append(
                {
                    'district': row['District'].strip(),
                    'date': dt,
                    'rainfall_mm': round(rain_mm, 2),
                }
            )

    with (PROCESSED_DIR / 'chennai_imd_district_daily_rainfall.csv').open('w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, fieldnames=['district', 'date', 'rainfall_mm'])
        w.writeheader()
        for r in imd_chennai_rows:
            w.writerow({**r, 'date': r['date'].date().isoformat()})

    # 4. Inspect Chennai-area stations in TN SW GW Telemetry Hourly Rainfall (2021-2025)
    rain_station_daily = defaultdict(lambda: {'rain_mm': 0.0, 'hours': 0, 'lat': 0.0, 'lon': 0.0})
    rain_station_coords = {}
    with (RAW_DIR / 'rainfall/rainfall_tel_hr_tn_2021_2025.csv').open('r', encoding='utf-8-sig', errors='replace') as f:
        reader = csv.DictReader(f)
        for row in reader:
            dist = (row.get('District') or '').strip().lower()
            try:
                lat = float((row.get('Latitude') or '').strip())
                lon = float((row.get('Longitude') or '').strip())
            except ValueError:
                continue
            in_chennai_area = dist == 'chennai' or (12.85 <= lat <= 13.25 and 80.10 <= lon <= 80.35)
            if not in_chennai_area:
                continue
            dt = parse_dt(row.get('Data Acquisition Time', ''))
            try:
                rain_val = float((row.get('Telemetry Hourly Rainfall (mm)') or '').strip())
            except ValueError:
                continue
            if dt is None or rain_val < 0:
                continue
            st = (row.get('Station') or '').strip()
            rain_station_coords[st] = (lat, lon, row.get('District', '').strip())
            day_key = (st, dt.date())
            rain_station_daily[day_key]['rain_mm'] += rain_val
            rain_station_daily[day_key]['hours'] += 1
            rain_station_daily[day_key]['lat'] = lat
            rain_station_daily[day_key]['lon'] = lon

    # Import into PostGIS cleanly with provenance
    with transaction.atomic():
        cgwb_src, _ = DatasetSource.objects.update_or_create(
            name='CGWB Ground Water Level Manual Quarterly (Chennai)',
            module='groundwater',
            defaults={
                'source_organization': 'Central Ground Water Board (CGWB) via NWIC',
                'source_url': CGWB_2021_2025_URL,
                'dataset_date': datetime.date(2025, 1, 30),
                'publication_date': None,
                'source_updated_date': datetime.date(2025, 1, 30),
                'temporal_start': datetime.date(1996, 1, 5),
                'temporal_end': datetime.date(2025, 1, 30),
                'update_frequency': 'Quarterly (Manual)',
                'geographic_coverage': 'Chennai District — 33 CGWB Monitoring Stations',
                'data_classification': 'real',
                'spatial_resolution': 'station',
                'licence': 'other-open (Government Open Data on NWIC)',
                'is_mock': False,
                'notes': 'Station-level quarterly groundwater depth (m bgl) extracted strictly for Chennai district; no missing values filled.',
            },
        )
        imd_src, _ = DatasetSource.objects.update_or_create(
            name='IMD DistrictWise Daily Rainfall (Chennai)',
            module='flooding',
            defaults={
                'source_organization': 'India Meteorological Department (IMD) via NWIC',
                'source_url': IMD_DAILY_URL,
                'dataset_date': datetime.date(2026, 12, 7),
                'publication_date': datetime.date(2026, 12, 7),
                'source_updated_date': datetime.date(2026, 12, 7),
                'temporal_start': datetime.date(2026, 8, 19),
                'temporal_end': datetime.date(2026, 12, 7),
                'update_frequency': 'Daily',
                'geographic_coverage': 'Chennai District (District-Wide Aggregate)',
                'data_classification': 'real',
                'spatial_resolution': 'district',
                'licence': 'IMD Public Meteorological Data on NWIC',
                'is_mock': False,
                'notes': 'District-level daily actual rainfall (mm); explicitly labeled district resolution (not ward resolution).',
            },
        )
        tn_rain_src, _ = DatasetSource.objects.update_or_create(
            name='TN SW GW Telemetry Hourly Rainfall (Chennai Area)',
            module='flooding',
            defaults={
                'source_organization': 'Tamil Nadu SW GW Data Centre via NWIC',
                'source_url': TN_RAIN_TEL_URL,
                'dataset_date': datetime.date(2025, 12, 31),
                'publication_date': None,
                'source_updated_date': datetime.date(2025, 12, 31),
                'temporal_start': datetime.date(2021, 1, 1),
                'temporal_end': datetime.date(2025, 12, 31),
                'update_frequency': 'Telemetry (Daily Aggregated)',
                'geographic_coverage': 'Chennai Area Rain Telemetry Stations (TN SW GW)',
                'data_classification': 'derived',
                'spatial_resolution': 'station',
                'licence': 'other-open',
                'is_mock': False,
                'notes': 'Daily accumulated sums built solely from reported telemetry hours inside Chennai area.',
            },
        )

        city_loc = Location.objects.get(city='Chennai', location_type='city', code='GCC-CITY', is_mock=False)
        zones = list(Location.objects.filter(city='Chennai', location_type='zone', is_mock=False))

        def match_parent_zone(pt):
            for z in zones:
                if z.boundary and z.boundary.contains(pt):
                    return z
            return city_loc

        station_locs = {}
        for idx, (st_name, (lat, lon)) in enumerate(sorted(station_coords.items()), start=1):
            pt = Point(lon, lat, srid=CHENNAI_EXCHANGE_SRID)
            code = f"CGWB-{st_name.upper().replace(' ', '_')[:45]}"
            loc, _ = Location.objects.update_or_create(
                city='Chennai',
                location_type='station',
                code=code,
                defaults={
                    'name': f'{st_name} (CGWB Well)',
                    'state': 'Tamil Nadu',
                    'country': 'India',
                    'parent': match_parent_zone(pt),
                    'centroid': pt,
                    'supported_modules': ['groundwater'],
                    'dataset_source': cgwb_src,
                    'is_mock': False,
                },
            )
            station_locs[st_name] = loc

        # Idempotent replace of CGWB real GroundwaterData records from this source
        GroundwaterData.objects.filter(dataset_source=cgwb_src, is_mock=False).delete()
        gw_objs = [
            GroundwaterData(
                location=station_locs[r['station']],
                dataset_source=cgwb_src,
                recorded_at=r['recorded_at'],
                spatial_resolution='station',
                water_table_depth_m=Decimal(str(r['depth_m'])),
                source_reference=r['station'],
                is_mock=False,
            )
            for r in gw_rows
        ]
        GroundwaterData.objects.bulk_create(gw_objs, batch_size=500)

        # Ingest IMD district daily rainfall onto GCC-CITY cleanly (district resolution)
        EnvironmentalData.objects.filter(dataset_source=imd_src, is_mock=False).delete()
        imd_objs = [
            EnvironmentalData(
                location=city_loc,
                dataset_source=imd_src,
                recorded_at=r['date'],
                spatial_resolution='district',
                rainfall_mm=Decimal(str(r['rainfall_mm'])),
                source_reference=f"IMD:{r['district']}",
                is_mock=False,
            )
            for r in imd_chennai_rows
        ]
        EnvironmentalData.objects.bulk_create(imd_objs, batch_size=500)

        # Ingest TN SW GW telemetry rainfall stations
        EnvironmentalData.objects.filter(dataset_source=tn_rain_src, is_mock=False).delete()
        rain_station_locs = {}
        for st_name, (lat, lon, dist_name) in sorted(rain_station_coords.items()):
            pt = Point(lon, lat, srid=CHENNAI_EXCHANGE_SRID)
            code = f"RAIN-{st_name.upper().replace(' ', '_')[:45]}"
            loc, _ = Location.objects.update_or_create(
                city='Chennai',
                location_type='station',
                code=code,
                defaults={
                    'name': f'{st_name} (Rain Gauge)',
                    'state': 'Tamil Nadu',
                    'country': 'India',
                    'parent': match_parent_zone(pt),
                    'centroid': pt,
                    'supported_modules': ['flooding'],
                    'dataset_source': tn_rain_src,
                    'is_mock': False,
                },
            )
            rain_station_locs[st_name] = loc

        rain_objs = [
            EnvironmentalData(
                location=rain_station_locs[st_name],
                dataset_source=tn_rain_src,
                recorded_at=datetime.datetime.combine(day, datetime.time(0, 0), tzinfo=datetime.timezone.utc),
                spatial_resolution='station',
                rainfall_mm=Decimal(str(round(vals['rain_mm'], 2))),
                source_reference=f"TNSWGW-RAIN:{st_name} ({vals['hours']}h)",
                is_mock=False,
            )
            for (st_name, day), vals in rain_station_daily.items()
        ]
        EnvironmentalData.objects.bulk_create(rain_objs, batch_size=500)

    manifest = {
        'module': '02_groundwater_rainfall',
        'generated_at': datetime.datetime.now(datetime.timezone.utc).isoformat(),
        'exchange_srid': CHENNAI_EXCHANGE_SRID,
        'projected_srid': CHENNAI_PROJECTED_SRID,
        'raw_sources': raw_meta,
        'summary': {
            'cgwb_chennai_stations': len(station_locs),
            'cgwb_groundwater_records': len(gw_objs),
            'cgwb_skipped_invalid_or_blank': skipped_gw,
            'gwr_blocks_valid': gwr_valid_count,
            'imd_chennai_daily_records': len(imd_objs),
            'tn_rain_telemetry_stations': len(rain_station_locs),
            'tn_rain_daily_aggregated_records': len(rain_objs),
        },
    }
    write_manifest('02_groundwater_rainfall.manifest.json', manifest)
    print(json.dumps(manifest['summary'], indent=2))


if __name__ == '__main__':
    main()
