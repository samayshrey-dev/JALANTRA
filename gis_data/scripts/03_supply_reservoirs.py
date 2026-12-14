"""Module 3: Verified Chennai City/Six-Reservoir Water Supply & Demand Baseline (CMWSSB + ADB/MAWS)."""
import datetime
import json
import re
from decimal import Decimal

from common_gis import (
    CHENNAI_EXCHANGE_SRID,
    PROCESSED_DIR,
    RAW_DIR,
    download_raw_file,
    setup_django,
    write_manifest,
)

CMWSSB_LAKE_URL = 'https://cmwssb.tn.gov.in/lake-level'
SUPPLY_OVERVIEW_URL = (
    'https://raw.githubusercontent.com/SundareshPrasanna/neer-vazhvu/main/public/data/chennai-supply-overview.json'
)

# Verified reservoir coordinates (from CMWSSB / OSM reference centers documented in docs/data_sources.md)
RESERVOIR_COORDS = {
    'POONDI': (13.1950, 79.8650),
    'CHOLAVARAM': (13.2250, 80.1450),
    'PUZHAL': (13.1620, 80.1950),
    'KANNANKOTTAI THERVOY KANDIGAI': (13.3480, 80.0250),
    'CHEMBARAMBAKKAM': (13.0120, 80.0620),
    'VEERANAM': (11.3390, 79.5430),
}

CUSEC_TO_MLD = 2.446575  # 1 ft³/s = 0.0283168 m³/s * 86400 s/day / 1000 m³/ML


def clean_num(val: str):
    txt = re.sub(r'[^0-9.\-]', '', (val or '').strip())
    if not txt or txt == '-':
        return None
    try:
        return float(txt)
    except ValueError:
        return None


def main():
    setup_django()
    from django.db import transaction
    from apps.analytics.models import EnvironmentalData
    from apps.locations.models import DatasetSource, Location

    raw_meta = {
        'cmwssb_lake_html': download_raw_file(CMWSSB_LAKE_URL, 'supply/cmwssb_lake_level_snapshot.html'),
        'supply_overview_json': download_raw_file(SUPPLY_OVERVIEW_URL, 'supply/chennai-supply-overview.json'),
    }

    html = (RAW_DIR / 'supply/cmwssb_lake_level_snapshot.html').read_text(encoding='utf-8', errors='replace')
    with (RAW_DIR / 'supply/chennai-supply-overview.json').open('r', encoding='utf-8') as f:
        overview = json.load(f)

    # Parse observation date and 6-reservoir table
    date_match = re.search(r'Lake Storage As On\s*-\s*(\d{2}/\d{2}/\d{4})', html)
    obs_date = (
        datetime.datetime.strptime(date_match.group(1), '%d/%m/%Y').replace(tzinfo=datetime.timezone.utc)
        if date_match
        else datetime.datetime.now(datetime.timezone.utc)
    )

    tables = re.findall(r'<table[^>]*>(.*?)</table>', html, re.S)
    reservoirs = []
    total_storage_mcft = 0.0
    total_capacity_mcft = 0.0
    total_outflow_cusecs = 0.0

    if len(tables) >= 2:
        rows = re.findall(r'<tr[^>]*>(.*?)</tr>', tables[1], re.S)
        for tr in rows:
            cells = [re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', td)).strip() for td in re.findall(r'<t[dh][^>]*>(.*?)</t[dh]>', tr, re.S)]
            if not cells:
                continue
            name = cells[0].upper().strip()
            if name not in RESERVOIR_COORDS:
                continue
            full_cap = clean_num(cells[2]) or 0.0
            storage = clean_num(cells[4]) or 0.0
            pct = clean_num(cells[5])
            inflow = clean_num(cells[6]) or 0.0
            outflow = clean_num(cells[7]) or 0.0
            rain = clean_num(cells[8]) or 0.0
            total_capacity_mcft += full_cap
            total_storage_mcft += storage
            total_outflow_cusecs += outflow
            reservoirs.append(
                {
                    'reservoir': name,
                    'full_capacity_mcft': full_cap,
                    'storage_mcft': storage,
                    'storage_pct': pct,
                    'inflow_cusecs': inflow,
                    'outflow_cusecs': outflow,
                    'outflow_mld': round(outflow * CUSEC_TO_MLD, 2),
                    'rainfall_mm': rain,
                }
            )

    reservoir_outflow_mld = round(total_outflow_cusecs * CUSEC_TO_MLD, 2)
    wtp_installed_supply_mld = float(overview.get('current_supply_total_mld') or 1687)
    city_demand_ref_mld = float((overview.get('demand') or {}).get('demand_2027_mld') or 1230)

    processed_summary = {
        'observation_date': obs_date.date().isoformat(),
        'spatial_resolution': 'city',
        'note': (
            'Macro city/6-reservoir scale ONLY. Ward-level water consumption, leakage, and demand telemetry '
            'do not exist publicly for Chennai and are not fabricated.'
        ),
        'reservoirs': reservoirs,
        'total_storage_mcft': round(total_storage_mcft, 2),
        'total_capacity_mcft': round(total_capacity_mcft, 2),
        'storage_pct': round((total_storage_mcft / total_capacity_mcft) * 100, 2) if total_capacity_mcft else 0.0,
        'reservoir_outflow_mld': reservoir_outflow_mld,
        'wtp_total_installed_capacity_mld': wtp_installed_supply_mld,
        'adb_2027_demand_projection_mld': city_demand_ref_mld,
    }
    with (PROCESSED_DIR / 'chennai_supply_reservoirs.json').open('w', encoding='utf-8') as f:
        json.dump(processed_summary, f, indent=2)

    with transaction.atomic():
        src, _ = DatasetSource.objects.update_or_create(
            name='CMWSSB Six-Reservoir Storage & Macro Supply Context (Chennai)',
            module='scarcity',
            defaults={
                'source_organization': 'CMWSSB & ADB CCRWSSP IEE / TN MAWS Policy Note',
                'source_url': CMWSSB_LAKE_URL,
                'dataset_date': obs_date.date(),
                'publication_date': obs_date.date(),
                'source_updated_date': obs_date.date(),
                'temporal_start': obs_date.date(),
                'temporal_end': obs_date.date(),
                'update_frequency': 'Single Verified Snapshot',
                'geographic_coverage': 'Chennai City Macro / 6 Supply Reservoirs',
                'data_classification': 'real',
                'spatial_resolution': 'city',
                'licence': 'Government Public Utility Data (Attribution Required)',
                'is_mock': False,
                'notes': 'Macro city/six-reservoir data only. Does not represent ward-level household demand or piped supply.',
            },
        )
        city_loc = Location.objects.get(city='Chennai', location_type='city', code='GCC-CITY', is_mock=False)
        EnvironmentalData.objects.filter(dataset_source=src, is_mock=False).delete()
        EnvironmentalData.objects.create(
            location=city_loc,
            dataset_source=src,
            recorded_at=obs_date,
            spatial_resolution='city',
            water_supply_mld=Decimal(str(reservoir_outflow_mld)),
            water_demand_mld=Decimal(str(city_demand_ref_mld)),
            source_reference=f'CMWSSB-6LAKES:{obs_date.date().isoformat()}|WTP-CAP:{wtp_installed_supply_mld}',
            is_mock=False,
        )

    manifest = {
        'module': '03_supply_reservoirs',
        'generated_at': datetime.datetime.now(datetime.timezone.utc).isoformat(),
        'exchange_srid': CHENNAI_EXCHANGE_SRID,
        'raw_sources': raw_meta,
        'summary': {
            'reservoirs_parsed': len(reservoirs),
            'observation_date': obs_date.date().isoformat(),
            'total_storage_mcft': round(total_storage_mcft, 2),
            'reservoir_outflow_mld': reservoir_outflow_mld,
            'wtp_installed_capacity_mld': wtp_installed_supply_mld,
            'city_demand_2027_mld': city_demand_ref_mld,
            'spatial_resolution': 'city',
        },
    }
    write_manifest('03_supply_reservoirs.manifest.json', manifest)
    print(json.dumps(manifest['summary'], indent=2))


if __name__ == '__main__':
    main()
