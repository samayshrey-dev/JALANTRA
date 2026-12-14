"""Module 5: Verified Chennai Water Quality Observations (TN SW GW Lab Chemistry + CPCB NWMP Audited)."""
import csv
import datetime
import json
from collections import defaultdict
from decimal import Decimal

from common_gis import (
    CHENNAI_EXCHANGE_SRID,
    PROCESSED_DIR,
    RAW_DIR,
    download_raw_file,
    setup_django,
    write_manifest,
)

TN_GWQ_URL = (
    'https://nwdp.nwic.gov.in/dataset/ec277fd5-25d3-418e-90b2-5939691cbc22/'
    'resource/b8a99f60-4910-46a3-9907-fe5ab4305a38/download/ground_water_quality_manual_half_yearly_1972_2025.csv'
)
CPCB_PHYS_URL = (
    'https://nwdp.nwic.gov.in/dataset/c547abaa-fbdc-4f46-b152-dc023be0c75c/'
    'resource/d44ae053-9b0f-420b-8851-f9ad67f1b0b5/download/swq_physical_parameter_manual_cpcb_tn_2021_2025.csv'
)
CPCB_CHEM_URL = (
    'https://nwdp.nwic.gov.in/dataset/d54d7702-d21f-408f-8dc0-2665bde47201/'
    'resource/acc41e2e-3da2-43d2-8e6a-0081cc64392a/download/swq_chemical_parameter_manual_cpcb_tn_2021_2025.csv'
)
CPCB_BIO_URL = (
    'https://nwdp.nwic.gov.in/dataset/e97bcc1b-895e-4eb9-a826-09d52f7b5ca0/'
    'resource/38d272b1-9f88-41d7-ac60-843bf0b447aa/download/swq_biological_parameter_manual_cpcb_tn_2021_2025.csv'
)


def to_float(raw: str):
    txt = (raw or '').strip()
    if not txt or txt in ('-', 'BDL', 'NT', 'NA', 'ND'):
        return None
    try:
        return float(txt)
    except ValueError:
        return None


def parse_dt(raw: str):
    raw = (raw or '').strip()
    for fmt in ('%d-%m-%Y %H:%M:%S', '%d-%m-%Y %H:%M', '%d-%m-%Y', '%Y-%m-%d %H:%M:%S', '%Y-%m-%d'):
        try:
            return datetime.datetime.strptime(raw, fmt).replace(tzinfo=datetime.timezone.utc)
        except ValueError:
            continue
    return None


def main():
    setup_django()
    from django.contrib.gis.geos import Point
    from django.db import transaction
    from apps.contamination.models import WaterQualityData
    from apps.locations.models import DatasetSource, Location

    raw_meta = {
        'tn_gwq': download_raw_file(TN_GWQ_URL, 'water_quality/ground_water_quality_manual_half_yearly_1972_2025.csv'),
        'cpcb_phys': download_raw_file(CPCB_PHYS_URL, 'water_quality/swq_physical_parameter_manual_cpcb_tn_2021_2025.csv'),
        'cpcb_chem': download_raw_file(CPCB_CHEM_URL, 'water_quality/swq_chemical_parameter_manual_cpcb_tn_2021_2025.csv'),
        'cpcb_bio': download_raw_file(CPCB_BIO_URL, 'water_quality/swq_biological_parameter_manual_cpcb_tn_2021_2025.csv'),
    }

    # 1. Process TN SW GW Half-Yearly Chennai Groundwater Chemistry (no interpolation, preserve original nulls)
    tn_samples = []
    tn_stations = {}
    with (RAW_DIR / 'water_quality/ground_water_quality_manual_half_yearly_1972_2025.csv').open(
        'r', encoding='utf-8-sig', errors='replace'
    ) as f:
        reader = csv.DictReader(f)
        for row in reader:
            if (row.get('District') or '').strip().lower() != 'chennai':
                continue
            dt = parse_dt(row.get('Sample Collection Date', ''))
            lat = to_float(row.get('Latitude', ''))
            lon = to_float(row.get('Longitude', ''))
            if dt is None or lat is None or lon is None or not (12.6 <= lat <= 13.6 and 79.7 <= lon <= 80.6):
                continue

            ph = to_float(row.get('Potential of Hydrogen_Gen (pH_GEN)', ''))
            tds = to_float(row.get('Total Dissolved Solids (TDS)', ''))
            nitrate = to_float(row.get('Nitrate (NO3)', ''))
            if ph is None and tds is None and nitrate is None:
                continue
            if ph is not None and not (0 <= ph <= 14):
                continue

            st_code = (row.get('Station Code') or '').strip()
            st_name = (row.get('Station Name') or st_code).strip()
            tn_stations[st_code] = (st_name, lat, lon)
            tn_samples.append(
                {
                    'station_code': st_code,
                    'station_name': st_name,
                    'lat': lat,
                    'lon': lon,
                    'sampled_at': dt,
                    'ph': ph,
                    'tds_mg_l': tds,
                    'nitrate_mg_l': nitrate,
                    'ec_us_cm': to_float(row.get('Electric Conductivity (EC_GEN)', '')),
                    'fluoride_mg_l': to_float(row.get('Fluoride (F)', '')),
                }
            )

    with (PROCESSED_DIR / 'chennai_tn_gwq_station_samples.csv').open('w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(
            f,
            fieldnames=['station_code', 'station_name', 'lat', 'lon', 'sampled_at', 'ph', 'tds_mg_l', 'nitrate_mg_l', 'ec_us_cm', 'fluoride_mg_l'],
        )
        w.writeheader()
        for r in tn_samples:
            w.writerow({**r, 'sampled_at': r['sampled_at'].isoformat()})

    # 2. Audit & filter sparse CPCB NWMP 2021-2025 CSVs using documented >= 2 non-null parameters threshold
    cpcb_merged = {}
    cpcb_stations = {}
    cpcb_raw_chennai_rows = 0
    cpcb_sparse_excluded = 0

    def merge_cpcb(rel_path, mapping):
        nonlocal cpcb_raw_chennai_rows
        with (RAW_DIR / rel_path).open('r', encoding='utf-8-sig', errors='replace') as f:
            for row in csv.DictReader(f):
                txt_loc = f"{row.get('District','')} {row.get('Station','')} {row.get('Local River','')}".lower()
                lat = to_float(row.get('Latitude', ''))
                lon = to_float(row.get('Longitude', ''))
                is_chennai = ('chennai' in txt_loc or 'adyar' in txt_loc or 'cooum' in txt_loc) or (
                    lat is not None and lon is not None and 12.7 <= lat <= 13.4 and 80.0 <= lon <= 80.4
                )
                if not is_chennai or lat is None or lon is None:
                    continue
                dt = parse_dt(row.get('Data Acquisition Time', ''))
                if dt is None:
                    continue
                if rel_path.endswith('physical_parameter_manual_cpcb_tn_2021_2025.csv'):
                    cpcb_raw_chennai_rows += 1
                st = (row.get('Station') or '').strip()
                key = (st, dt)
                rec = cpcb_merged.setdefault(key, {'station': st, 'lat': lat, 'lon': lon, 'sampled_at': dt, 'params': {}})
                cpcb_stations[st] = (lat, lon)
                for src_col, dst_key in mapping.items():
                    v = to_float(row.get(src_col, ''))
                    if v is not None:
                        rec['params'][dst_key] = v

    merge_cpcb(
        'water_quality/swq_physical_parameter_manual_cpcb_tn_2021_2025.csv',
        {'Turbidity (NTU)': 'turbidity_ntu', 'Total Solids (mg/L)': 'tds_mg_l'},
    )
    merge_cpcb(
        'water_quality/swq_chemical_parameter_manual_cpcb_tn_2021_2025.csv',
        {
            'Potential of Hydrogen (pH)': 'ph',
            'Total Dissolved Solids (mg/L)': 'tds_mg_l',
            'Dissolved oxygen (mg/L)': 'dissolved_oxygen_mg_l',
            'Nitrate (mg/L)': 'nitrate_mg_l',
        },
    )
    merge_cpcb(
        'water_quality/swq_biological_parameter_manual_cpcb_tn_2021_2025.csv',
        {'Fecal Coliform (MPN/100mL)': 'fecal_coliform_cfu'},
    )

    cpcb_valid_samples = []
    for rec in cpcb_merged.values():
        p = rec['params']
        if 'ph' in p and not (0 <= p['ph'] <= 14):
            p.pop('ph', None)
        if len(p) >= 2:
            cpcb_valid_samples.append(rec)
        else:
            cpcb_sparse_excluded += 1

    with transaction.atomic():
        tn_src, _ = DatasetSource.objects.update_or_create(
            name='TN SW GW Ground Water Quality Manual Half-Yearly (Chennai)',
            module='contamination',
            defaults={
                'source_organization': 'Tamil Nadu SW GW Data Centre via NWIC',
                'source_url': TN_GWQ_URL,
                'dataset_date': datetime.date(2023, 7, 13),
                'publication_date': None,
                'source_updated_date': datetime.date(2023, 7, 13),
                'temporal_start': datetime.date(1972, 8, 1),
                'temporal_end': datetime.date(2023, 7, 13),
                'update_frequency': 'Half-Yearly (Manual)',
                'geographic_coverage': 'Chennai District — 61 TN SW GW Borewell Stations',
                'data_classification': 'real',
                'spatial_resolution': 'station',
                'licence': 'other-nc (Non-Commercial Government Open Data on NWIC)',
                'is_mock': False,
                'notes': 'Station groundwater physicochemical measurements (pH, TDS, NO3). Lacks microbial/DO; never implies drinking-water safety.',
            },
        )
        cpcb_src, _ = DatasetSource.objects.update_or_create(
            name='CPCB NWMP Surface Water Quality Manual (Chennai, 2021-2025)',
            module='contamination',
            defaults={
                'source_organization': 'Central Pollution Control Board (CPCB) via NWIC',
                'source_url': CPCB_CHEM_URL,
                'dataset_date': datetime.date(2021, 12, 3),
                'publication_date': None,
                'source_updated_date': datetime.date(2021, 12, 3),
                'temporal_start': datetime.date(2021, 1, 6),
                'temporal_end': datetime.date(2021, 12, 3),
                'update_frequency': 'Periodic (Manual)',
                'geographic_coverage': 'Chennai Lakes & Waterways — 16 CPCB NWMP Stations',
                'data_classification': 'real',
                'spatial_resolution': 'station',
                'licence': 'other-open',
                'is_mock': False,
                'notes': 'Filtered strictly to samples with >=2 non-null parameters without filling missing values.',
            },
        )

        city_loc = Location.objects.get(city='Chennai', location_type='city', code='GCC-CITY', is_mock=False)
        zones = list(Location.objects.filter(city='Chennai', location_type='zone', is_mock=False))

        def match_parent(pt):
            for z in zones:
                if z.boundary and z.boundary.contains(pt):
                    return z
            return city_loc

        WaterQualityData.objects.filter(dataset_source__in=[tn_src, cpcb_src], is_mock=False).delete()

        tn_loc_map = {}
        for st_code, (st_name, lat, lon) in tn_stations.items():
            pt = Point(lon, lat, srid=CHENNAI_EXCHANGE_SRID)
            code = f"WQ-TN-{st_code[:45]}"
            loc, _ = Location.objects.update_or_create(
                city='Chennai',
                location_type='station',
                code=code,
                defaults={
                    'name': f'{st_name} (TN GWQ Station)',
                    'state': 'Tamil Nadu',
                    'country': 'India',
                    'parent': match_parent(pt),
                    'centroid': pt,
                    'supported_modules': ['contamination'],
                    'dataset_source': tn_src,
                    'is_mock': False,
                },
            )
            tn_loc_map[st_code] = loc

        wq_objs = [
            WaterQualityData(
                location=tn_loc_map[r['station_code']],
                dataset_source=tn_src,
                sampled_at=r['sampled_at'],
                spatial_resolution='station',
                ph=Decimal(str(round(r['ph'], 2))) if r['ph'] is not None else None,
                tds_mg_l=Decimal(str(round(r['tds_mg_l'], 2))) if r['tds_mg_l'] is not None else None,
                nitrate_mg_l=Decimal(str(round(r['nitrate_mg_l'], 2))) if r['nitrate_mg_l'] is not None else None,
                lab_verified=True,
                source_reference=f"TNSWGW-GWQ:{r['station_code']}",
                is_mock=False,
            )
            for r in tn_samples
        ]

        cpcb_loc_map = {}
        for rec in cpcb_valid_samples:
            st = rec['station']
            if st not in cpcb_loc_map:
                pt = Point(rec['lon'], rec['lat'], srid=CHENNAI_EXCHANGE_SRID)
                code = f"WQ-CPCB-{abs(hash(st)) % 100000:05d}"
                loc, _ = Location.objects.update_or_create(
                    city='Chennai',
                    location_type='station',
                    code=code,
                    defaults={
                        'name': f'{st} (CPCB NWMP)',
                        'state': 'Tamil Nadu',
                        'country': 'India',
                        'parent': match_parent(pt),
                        'centroid': pt,
                        'supported_modules': ['contamination'],
                        'dataset_source': cpcb_src,
                        'is_mock': False,
                    },
                )
                cpcb_loc_map[st] = loc
            p = rec['params']
            wq_objs.append(
                WaterQualityData(
                    location=cpcb_loc_map[st],
                    dataset_source=cpcb_src,
                    sampled_at=rec['sampled_at'],
                    spatial_resolution='station',
                    ph=Decimal(str(round(p['ph'], 2))) if 'ph' in p else None,
                    tds_mg_l=Decimal(str(round(p['tds_mg_l'], 2))) if 'tds_mg_l' in p else None,
                    turbidity_ntu=Decimal(str(round(p['turbidity_ntu'], 2))) if 'turbidity_ntu' in p else None,
                    dissolved_oxygen_mg_l=Decimal(str(round(p['dissolved_oxygen_mg_l'], 2))) if 'dissolved_oxygen_mg_l' in p else None,
                    nitrate_mg_l=Decimal(str(round(p['nitrate_mg_l'], 2))) if 'nitrate_mg_l' in p else None,
                    fecal_coliform_cfu=Decimal(str(round(p['fecal_coliform_cfu'], 2))) if 'fecal_coliform_cfu' in p else None,
                    lab_verified=True,
                    source_reference=f'CPCB-NWMP:{st}',
                    is_mock=False,
                )
            )

        WaterQualityData.objects.bulk_create(wq_objs, batch_size=500)

    manifest = {
        'module': '05_water_quality',
        'generated_at': datetime.datetime.now(datetime.timezone.utc).isoformat(),
        'exchange_srid': CHENNAI_EXCHANGE_SRID,
        'raw_sources': raw_meta,
        'summary': {
            'tn_gwq_stations': len(tn_loc_map),
            'tn_gwq_samples_ingested': len(tn_samples),
            'cpcb_merged_sample_timestamps': len(cpcb_merged),
            'cpcb_valid_samples_ge_2_params': len(cpcb_valid_samples),
            'cpcb_sparse_samples_excluded': cpcb_sparse_excluded,
            'total_real_water_quality_records': len(wq_objs),
        },
    }
    write_manifest('05_water_quality.manifest.json', manifest)
    print(json.dumps(manifest['summary'], indent=2))


if __name__ == '__main__':
    main()
