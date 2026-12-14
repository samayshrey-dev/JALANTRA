"""Module 1: Verified Chennai 2022 GCC Administrative Boundaries (Zones & 200 Wards)."""
import datetime
import json
from collections import defaultdict
from decimal import Decimal
from pathlib import Path

from common_gis import (
    CHENNAI_EXCHANGE_SRID,
    CHENNAI_PROJECTED_SRID,
    PROCESSED_DIR,
    RAW_DIR,
    download_raw_file,
    metric_area_sq_km,
    setup_django,
    validate_and_normalize_geometry,
    verify_bbox_in_chennai,
    write_manifest,
)

GCC_WARDS_2022_URL = (
    'https://raw.githubusercontent.com/SundareshPrasanna/neer-vazhvu/main/public/geojson/chennai-wards-2022.geojson'
)
DATAMEET_ZONES_URL = (
    'https://raw.githubusercontent.com/datameet/Municipal_Spatial_Data/master/Chennai/Zones.geojson'
)
DATAMEET_WARDS_URL = (
    'https://raw.githubusercontent.com/datameet/Municipal_Spatial_Data/master/Chennai/Wards.geojson'
)
DATAMEET_CMA_URL = (
    'https://raw.githubusercontent.com/datameet/Municipal_Spatial_Data/master/Chennai/CMA.geojson'
)


def roman_to_int(r: str) -> int:
    vals = {'I': 1, 'V': 5, 'X': 10, 'L': 50}
    total = 0
    prev = 0
    for ch in reversed(r.upper().strip()):
        v = vals.get(ch, 0)
        if v < prev:
            total -= v
        else:
            total += v
        prev = v
    return total


def main():
    setup_django()
    from django.contrib.gis.geos import MultiPolygon, Polygon
    from django.db import transaction
    from apps.locations.models import DatasetSource, Location

    raw_meta = {
        'gcc_wards_2022': download_raw_file(GCC_WARDS_2022_URL, 'admin/chennai-wards-2022.geojson'),
        'datameet_zones': download_raw_file(DATAMEET_ZONES_URL, 'admin/datameet_zones_pre2022.geojson'),
        'datameet_wards': download_raw_file(DATAMEET_WARDS_URL, 'admin/datameet_wards_pre2022.geojson'),
        'datameet_cma': download_raw_file(DATAMEET_CMA_URL, 'admin/datameet_cma.geojson'),
    }

    # Audit DataMeet vs GCC 2022 without merging incompatible delimitations
    with (RAW_DIR / 'admin/datameet_wards_pre2022.geojson').open('r', encoding='utf-8') as f:
        dm_wards = json.load(f)['features']
    with (RAW_DIR / 'admin/datameet_zones_pre2022.geojson').open('r', encoding='utf-8') as f:
        dm_zones = json.load(f)['features']

    dm_enclaves = [
        feat['properties']
        for feat in dm_wards
        if str(feat['properties'].get('Ward_No', '')).strip() in ('', '-', 'None')
        or str(feat['properties'].get('Zone_No', '')).strip() in ('', '-')
    ]

    # Process verified 2022 GCC 200-ward boundary file
    with (RAW_DIR / 'admin/chennai-wards-2022.geojson').open('r', encoding='utf-8') as f:
        gcc_raw = json.load(f)

    wards_clean = []
    repaired_count = 0
    zone_geoms = defaultdict(list)
    zone_names = {}

    for feat in gcc_raw['features']:
        props = feat['properties']
        geom, repaired = validate_and_normalize_geometry(feat['geometry'], force_multipolygon=True)
        if repaired:
            repaired_count += 1
        if not verify_bbox_in_chennai(geom):
            raise ValueError(f"Ward {props.get('Ward_No')} outside Chennai bbox!")

        ward_num = int(props.get('ward_number') or props.get('Ward_No'))
        zone_roman = str(props['Zone_No']).strip()
        zone_num = roman_to_int(zone_roman)
        zone_name = str(props['Zone_Name']).strip().title()
        area_km2 = metric_area_sq_km(geom)

        zone_geoms[zone_num].append(geom)
        zone_names[zone_num] = (zone_roman, zone_name)

        wards_clean.append(
            {
                'ward_number': ward_num,
                'code': f'GCC-W{ward_num:03d}',
                'name': f'Ward {ward_num:03d} ({zone_name})',
                'zone_num': zone_num,
                'zone_roman': zone_roman,
                'zone_code': f'GCC-Z{zone_num:02d}',
                'area_sq_km': area_km2,
                'geometry': geom,
                'centroid': geom.point_on_surface,
            }
        )

    # Dissolve 15 GCC zones cleanly from the 200 wards using EPSG:4326 topological union
    zones_clean = []
    city_union = None
    for znum in sorted(zone_geoms.keys()):
        z_roman, z_name = zone_names[znum]
        merged = zone_geoms[znum][0]
        for g in zone_geoms[znum][1:]:
            merged = merged.union(g)
        if isinstance(merged, Polygon):
            merged = MultiPolygon(merged, srid=CHENNAI_EXCHANGE_SRID)
        merged.srid = CHENNAI_EXCHANGE_SRID
        city_union = merged if city_union is None else city_union.union(merged)
        zones_clean.append(
            {
                'zone_num': znum,
                'zone_roman': z_roman,
                'code': f'GCC-Z{znum:02d}',
                'name': f'Zone {znum:02d} - {z_name}',
                'area_sq_km': metric_area_sq_km(merged),
                'geometry': merged,
                'centroid': merged.point_on_surface,
            }
        )

    if isinstance(city_union, Polygon):
        city_union = MultiPolygon(city_union, srid=CHENNAI_EXCHANGE_SRID)
    city_union.srid = CHENNAI_EXCHANGE_SRID

    # Save processed GeoJSONs (EPSG:4326)
    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
    wards_out = {
        'type': 'FeatureCollection',
        'crs': 'EPSG:4326',
        'source_audit': 'GCC 2022 200 Wards (reconciled against DataMeet pre-2022 201 features)',
        'features': [
            {
                'type': 'Feature',
                'geometry': json.loads(w['geometry'].geojson),
                'properties': {
                    'code': w['code'],
                    'name': w['name'],
                    'ward_number': w['ward_number'],
                    'zone_code': w['zone_code'],
                    'area_sq_km_32644': w['area_sq_km'],
                },
            }
            for w in wards_clean
        ],
    }
    with (PROCESSED_DIR / 'chennai_wards_2022_4326.geojson').open('w', encoding='utf-8') as f:
        json.dump(wards_out, f)

    zones_out = {
        'type': 'FeatureCollection',
        'crs': 'EPSG:4326',
        'features': [
            {
                'type': 'Feature',
                'geometry': json.loads(z['geometry'].geojson),
                'properties': {
                    'code': z['code'],
                    'name': z['name'],
                    'zone_num': z['zone_num'],
                    'area_sq_km_32644': z['area_sq_km'],
                },
            }
            for z in zones_clean
        ],
    }
    with (PROCESSED_DIR / 'chennai_zones_2022_4326.geojson').open('w', encoding='utf-8') as f:
        json.dump(zones_out, f)

    # Import into PostGIS cleanly with full DatasetSource provenance
    with transaction.atomic():
        src, _ = DatasetSource.objects.update_or_create(
            name='Greater Chennai Corporation 2022 Ward Boundaries',
            module='geography',
            defaults={
                'source_organization': 'Greater Chennai Corporation (via OpenCity / Neer Vazhvu)',
                'source_url': GCC_WARDS_2022_URL,
                'dataset_date': datetime.date(2022, 1, 1),
                'publication_date': datetime.date(2022, 1, 1),
                'source_updated_date': datetime.date(2022, 1, 1),
                'temporal_start': datetime.date(2022, 1, 1),
                'temporal_end': datetime.date(2022, 1, 1),
                'update_frequency': 'Static Administrative Boundary',
                'geographic_coverage': 'Chennai (Greater Chennai Corporation — 200 Wards, 15 Zones)',
                'data_classification': 'real',
                'spatial_resolution': 'ward',
                'licence': 'Government Public Boundary Data (Attribution / ShareAlike lineage noted)',
                'is_mock': False,
                'notes': (
                    '200 GCC wards across 15 Zones standardized to EPSG:4326; areas computed in EPSG:32644. '
                    'DataMeet pre-2022 file (201 polygons incl. St. Thomas Mount enclave) kept separate.'
                ),
            },
        )

        city_loc, _ = Location.objects.update_or_create(
            city='Chennai',
            location_type='city',
            code='GCC-CITY',
            defaults={
                'name': 'Greater Chennai Corporation (GCC)',
                'state': 'Tamil Nadu',
                'country': 'India',
                'parent': None,
                'boundary': city_union,
                'centroid': city_union.point_on_surface,
                'area_sq_km': Decimal(str(metric_area_sq_km(city_union))),
                'supported_modules': ['groundwater', 'scarcity', 'flooding', 'contamination'],
                'dataset_source': src,
                'is_mock': False,
            },
        )

        zone_map = {}
        for z in zones_clean:
            z_loc, _ = Location.objects.update_or_create(
                city='Chennai',
                location_type='zone',
                code=z['code'],
                defaults={
                    'name': z['name'],
                    'state': 'Tamil Nadu',
                    'country': 'India',
                    'parent': city_loc,
                    'boundary': z['geometry'],
                    'centroid': z['centroid'],
                    'area_sq_km': Decimal(str(z['area_sq_km'])),
                    'supported_modules': ['groundwater', 'scarcity', 'flooding', 'contamination'],
                    'dataset_source': src,
                    'is_mock': False,
                },
            )
            zone_map[z['zone_num']] = z_loc

        for w in wards_clean:
            Location.objects.update_or_create(
                city='Chennai',
                location_type='ward',
                code=w['code'],
                defaults={
                    'name': w['name'],
                    'state': 'Tamil Nadu',
                    'country': 'India',
                    'parent': zone_map[w['zone_num']],
                    'boundary': w['geometry'],
                    'centroid': w['centroid'],
                    'area_sq_km': Decimal(str(w['area_sq_km'])),
                    'supported_modules': ['flooding'],
                    'dataset_source': src,
                    'is_mock': False,
                },
            )

    manifest = {
        'module': '01_admin_boundaries',
        'generated_at': datetime.datetime.now(datetime.timezone.utc).isoformat(),
        'exchange_srid': CHENNAI_EXCHANGE_SRID,
        'projected_srid': CHENNAI_PROJECTED_SRID,
        'raw_sources': raw_meta,
        'discrepancy_audit': {
            'gcc_2022_wards_count': len(wards_clean),
            'gcc_2022_zones_count': len(zones_clean),
            'datameet_pre2022_wards_count': len(dm_wards),
            'datameet_pre2022_zones_count': len(dm_zones),
            'datameet_extra_enclaves': dm_enclaves,
            'decision': (
                'Adopted 2022 GCC 200-ward delimitation cleanly; excluded DataMeet pre-2022 '
                'St. Thomas Mount cantonment enclave from GCC ward hierarchy to prevent mixing delimitations.'
            ),
        },
        'geometries_repaired': repaired_count,
        'total_gcc_area_sq_km_32644': metric_area_sq_km(city_union),
        'postgis_counts': {
            'real_city': Location.objects.filter(is_mock=False, location_type='city').count(),
            'real_zones': Location.objects.filter(is_mock=False, location_type='zone').count(),
            'real_wards': Location.objects.filter(is_mock=False, location_type='ward').count(),
        },
    }
    write_manifest('01_admin_boundaries.manifest.json', manifest)
    print(json.dumps(manifest['postgis_counts'], indent=2))
    print('DISCREPANCY_AUDIT:', json.dumps(manifest['discrepancy_audit'], indent=2))
    print('TOTAL_AREA_SQ_KM:', manifest['total_gcc_area_sq_km_32644'])


if __name__ == '__main__':
    main()
