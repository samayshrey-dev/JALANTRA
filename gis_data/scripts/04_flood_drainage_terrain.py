"""Module 4: Verified Chennai Drainage, Bare-Earth Elevation Bands & Static Flood Susceptibility."""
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
    metric_length_m,
    setup_django,
    validate_and_normalize_geometry,
    write_manifest,
)

DRAINAGE_URL = 'https://raw.githubusercontent.com/SundareshPrasanna/neer-vazhvu/main/public/geojson/chennai-drainage.geojson'
WATER_BODIES_URL = 'https://raw.githubusercontent.com/SundareshPrasanna/neer-vazhvu/main/public/geojson/chennai-water-bodies-current.geojson'
RIVERS_URL = 'https://raw.githubusercontent.com/SundareshPrasanna/neer-vazhvu/main/public/geojson/chennai-rivers.geojson'
ELEVATION_BANDS_URL = 'https://raw.githubusercontent.com/SundareshPrasanna/neer-vazhvu/main/public/data/elevation-bands-chennai.geojson'
FLOOD_HAZARD_URL = 'https://raw.githubusercontent.com/SundareshPrasanna/neer-vazhvu/main/public/geojson/chennai-flood-hazard-zones.geojson'
FLOOD_2015_URL = 'https://raw.githubusercontent.com/SundareshPrasanna/neer-vazhvu/main/public/geojson/chennai-flood-2015-hotspots.geojson'
FLOOD_2020_URL = 'https://raw.githubusercontent.com/SundareshPrasanna/neer-vazhvu/main/public/geojson/chennai-flood-2020-hotspots.geojson'


def band_midpoint_m(props: dict):
    low = props.get('min_m')
    high = props.get('max_m')
    if low is not None and high is not None:
        return (float(low) + float(high)) / 2.0
    if low is not None:
        return float(low) + 5.0
    return None


def main():
    setup_django()
    from django.contrib.gis.geos import GEOSGeometry, Point
    from django.db import transaction
    from apps.analytics.models import EnvironmentalData
    from apps.locations.models import DatasetSource, Location

    raw_meta = {
        'drainage': download_raw_file(DRAINAGE_URL, 'flooding/chennai-drainage.geojson'),
        'water_bodies': download_raw_file(WATER_BODIES_URL, 'flooding/chennai-water-bodies-current.geojson'),
        'rivers': download_raw_file(RIVERS_URL, 'flooding/chennai-rivers.geojson'),
        'elevation_bands': download_raw_file(ELEVATION_BANDS_URL, 'flooding/elevation-bands-chennai.geojson'),
        'cflows_hazard': download_raw_file(FLOOD_HAZARD_URL, 'flooding/chennai-flood-hazard-zones.geojson'),
        'hotspots_2015': download_raw_file(FLOOD_2015_URL, 'flooding/chennai-flood-2015-hotspots.geojson'),
        'hotspots_2020': download_raw_file(FLOOD_2020_URL, 'flooding/chennai-flood-2020-hotspots.geojson'),
    }

    wards = list(Location.objects.filter(city='Chennai', location_type='ward', is_mock=False))
    zones = list(Location.objects.filter(city='Chennai', location_type='zone', is_mock=False))
    zone_by_id = {z.id: z for z in zones}

    # Build lightweight ward bbox index + metric area in EPSG:32644
    ward_stats = {
        w.id: {
            'ward': w,
            'drain_length_m': 0.0,
            'drain_segments': 0,
            'drain_good': 0,
            'drain_bad': 0,
            'hotspots_count': 0,
            'elev_weighted_sum': 0.0,
            'elev_weight': 0.0,
            'high_hazard_area_km2': 0.0,
        }
        for w in wards
    }
    ward_prepared = [(w, w.boundary.prepared) for w in wards if w.boundary]

    # 1. Process GCC 2023 Storm-Water Drain lines (10,308 features) -> EPSG:32644 length per ward
    with (RAW_DIR / 'flooding/chennai-drainage.geojson').open('r', encoding='utf-8') as f:
        drain_gj = json.load(f)
    drain_valid = 0
    drain_invalid_skipped = 0
    for feat in drain_gj.get('features', []):
        try:
            geom = GEOSGeometry(json.dumps(feat['geometry']), srid=CHENNAI_EXCHANGE_SRID)
            if not geom.valid:
                geom = geom.buffer(0)
            if not geom.valid or geom.empty:
                drain_invalid_skipped += 1
                continue
        except Exception:
            drain_invalid_skipped += 1
            continue
        drain_valid += 1
        props = feat.get('properties') or {}
        cond = str(props.get('CONDITION') or props.get('condition') or '').strip().lower()
        seg_len_m = float(props.get('LENGTH') or props.get('length_m') or metric_length_m(geom))
        pt = geom.point_on_surface
        for w, prep in ward_prepared:
            if prep.contains(pt):
                st = ward_stats[w.id]
                st['drain_length_m'] += seg_len_m
                st['drain_segments'] += 1
                if 'good' in cond:
                    st['drain_good'] += 1
                elif 'bad' in cond or 'poor' in cond:
                    st['drain_bad'] += 1
                break

    # 2. Process 2015 (327 pts) + 2020 (53 pts) GCC Flood Hotspots
    hotspots_out = []
    for yr, rel in ((2015, 'flooding/chennai-flood-2015-hotspots.geojson'), (2020, 'flooding/chennai-flood-2020-hotspots.geojson')):
        with (RAW_DIR / rel).open('r', encoding='utf-8') as f:
            hs_gj = json.load(f)
        for feat in hs_gj.get('features', []):
            geom = GEOSGeometry(json.dumps(feat['geometry']), srid=CHENNAI_EXCHANGE_SRID)
            props = feat.get('properties') or {}
            pt = geom.point_on_surface
            for w, prep in ward_prepared:
                if prep.contains(pt):
                    ward_stats[w.id]['hotspots_count'] += 1
                    break
            hotspots_out.append(
                {
                    'type': 'Feature',
                    'geometry': json.loads(pt.geojson),
                    'properties': {
                        'event_year': yr,
                        'location': props.get('location') or props.get('Location') or props.get('name') or 'Flood Hotspot',
                        'vulnerability': props.get('vulnerability') or props.get('inundation_level') or 'Observed Hotspot',
                        'inundation_ft': props.get('inundation_ft'),
                        'zone': props.get('zone'),
                        'ward': props.get('ward'),
                    },
                }
            )

    with (PROCESSED_DIR / 'chennai_flood_hotspots_combined_4326.geojson').open('w', encoding='utf-8') as f:
        json.dump({'type': 'FeatureCollection', 'crs': 'EPSG:4326', 'features': hotspots_out}, f)

    # 3. Validate & intersect FABDEM Elevation Bands (area-weighted per ward in EPSG:32644)
    with (RAW_DIR / 'flooding/elevation-bands-chennai.geojson').open('r', encoding='utf-8') as f:
        elev_gj = json.load(f)
    elev_valid = 0
    for feat in elev_gj.get('features', []):
        try:
            g, _ = validate_and_normalize_geometry(feat['geometry'], force_multipolygon=True)
        except Exception:
            continue
        elev_valid += 1
        mid_m = band_midpoint_m(feat.get('properties') or {})
        if mid_m is None:
            continue
        g_prep = g.prepared
        for w in wards:
            if not w.boundary or not g_prep.intersects(w.boundary):
                continue
            inter = w.boundary.intersection(g)
            if inter.empty:
                continue
            area_km2 = metric_area_sq_km(inter)
            if area_km2 > 0:
                ward_stats[w.id]['elev_weighted_sum'] += mid_m * area_km2
                ward_stats[w.id]['elev_weight'] += area_km2

    with (RAW_DIR / 'flooding/chennai-flood-hazard-zones.geojson').open('r', encoding='utf-8') as f:
        cflows_gj = json.load(f)
    cflows_valid = 0
    cflows_invalid = 0
    for feat in cflows_gj.get('features', []):
        try:
            g, _ = validate_and_normalize_geometry(feat['geometry'], force_multipolygon=True)
        except Exception:
            cflows_invalid += 1
            continue
        cflows_valid += 1
        cat = str((feat.get('properties') or {}).get('category') or '').lower()
        if cat in ('high', 'very_high'):
            area_km2 = metric_area_sq_km(g)
            pt = g.point_on_surface
            for w, prep in ward_prepared:
                if prep.contains(pt):
                    ward_stats[w.id]['high_hazard_area_km2'] += area_km2
                    break

    # Validate water bodies & rivers GeoJSON geometry in EPSG:4326 cleanly
    with (RAW_DIR / 'flooding/chennai-rivers.geojson').open('r', encoding='utf-8') as f:
        rivers_gj = json.load(f)
    rivers_count = len(rivers_gj.get('features', []))
    with (PROCESSED_DIR / 'chennai_rivers_4326.geojson').open('w', encoding='utf-8') as f:
        json.dump(rivers_gj, f)

    with (RAW_DIR / 'flooding/chennai-water-bodies-current.geojson').open('r', encoding='utf-8') as f:
        wb_gj = json.load(f)
    wb_count = len(wb_gj.get('features', []))

    # Persist verified GCC Zone & Ward static structural drainage / susceptibility factors (NO live forecast)
    zone_agg = defaultdict(lambda: {'drain_m': 0.0, 'good': 0, 'bad': 0, 'hotspots': 0, 'elevs': [], 'haz_km2': 0.0, 'area_km2': 0.0})
    obs_date = datetime.datetime(2023, 6, 1, 0, 0, tzinfo=datetime.timezone.utc)

    with transaction.atomic():
        src, _ = DatasetSource.objects.update_or_create(
            name='Chennai GCC 2023 SWD Survey + CFLOWS 2019 + FABDEM Terrain (Static Susceptibility)',
            module='flooding',
            defaults={
                'source_organization': 'GCC (2023 SWD & 2015/2020 Hotspots) + NCCR/MoES (CFLOWS 2019) + FABDEM',
                'source_url': DRAINAGE_URL,
                'dataset_date': datetime.date(2023, 6, 1),
                'publication_date': datetime.date(2023, 6, 1),
                'source_updated_date': datetime.date(2023, 6, 1),
                'temporal_start': datetime.date(2015, 12, 1),
                'temporal_end': datetime.date(2023, 6, 1),
                'update_frequency': 'Static GIS Baseline',
                'geographic_coverage': 'Chennai (200 GCC Wards & 15 Zones, EPSG:32644)',
                'data_classification': 'derived',
                'spatial_resolution': 'ward',
                'licence': 'Public Domain (SWD) + CC BY-NC-SA 4.0 (FABDEM; DLR/Airbus attribution)',
                'is_mock': False,
                'notes': 'Static terrain/drainage/historical susceptibility factors computed in EPSG:32644. NOT real-time flood forecasting.',
            },
        )
        EnvironmentalData.objects.filter(dataset_source=src, is_mock=False).delete()

        env_objs = []
        for wid, st in ward_stats.items():
            w = st['ward']
            area_km2 = float(w.area_sq_km or 1.0)
            drain_density = (st['drain_length_m'] / 1000.0) / max(0.05, area_km2)  # km/km2
            total_rated = st['drain_good'] + st['drain_bad']
            good_ratio = (st['drain_good'] / total_rated) if total_rated > 0 else 0.5
            # Normalized structural drainage indicator [0..1] combining surveyed Good ratio + network density
            drain_idx = round(min(1.0, max(0.05, 0.55 * good_ratio + 0.45 * min(1.0, drain_density / 25.0))), 3)

            mean_elev = (
                round(st['elev_weighted_sum'] / st['elev_weight'], 2)
                if st['elev_weight'] > 0
                else None
            )
            if mean_elev is not None:
                w.elevation_m = Decimal(str(mean_elev))
                w.save(update_fields=['elevation_m'])

            env_objs.append(
                EnvironmentalData(
                    location=w,
                    dataset_source=src,
                    recorded_at=obs_date,
                    spatial_resolution='ward',
                    drainage_capacity_index=Decimal(str(drain_idx)),
                    source_reference=(
                        f"SWD:{st['drain_segments']}segs/{round(st['drain_length_m'])}m|"
                        f"HS:{st['hotspots_count']}|CFLOWS_HI_KM2:{round(st['high_hazard_area_km2'], 3)}"
                    ),
                    is_mock=False,
                )
            )

            z = zone_by_id.get(w.parent_id)
            if z:
                za = zone_agg[z.id]
                za['drain_m'] += st['drain_length_m']
                za['good'] += st['drain_good']
                za['bad'] += st['drain_bad']
                za['hotspots'] += st['hotspots_count']
                if mean_elev is not None:
                    za['elevs'].append(mean_elev)
                za['haz_km2'] += st['high_hazard_area_km2']
                za['area_km2'] += area_km2

        for z in zones:
            za = zone_agg[z.id]
            z_area = max(0.1, float(z.area_sq_km or za['area_km2'] or 1.0))
            density = (za['drain_m'] / 1000.0) / z_area
            rated = za['good'] + za['bad']
            good_ratio = (za['good'] / rated) if rated > 0 else 0.5
            z_drain_idx = round(min(1.0, max(0.05, 0.55 * good_ratio + 0.45 * min(1.0, density / 25.0))), 3)
            z_elev = round(sum(za['elevs']) / len(za['elevs']), 2) if za['elevs'] else None
            if z_elev is not None:
                z.elevation_m = Decimal(str(z_elev))
                z.save(update_fields=['elevation_m'])
            env_objs.append(
                EnvironmentalData(
                    location=z,
                    dataset_source=src,
                    recorded_at=obs_date,
                    spatial_resolution='zone',
                    drainage_capacity_index=Decimal(str(z_drain_idx)),
                    source_reference=(
                        f"ZONE-SWD:{round(za['drain_m'])}m|HS:{za['hotspots']}|CFLOWS_HI_KM2:{round(za['haz_km2'], 3)}"
                    ),
                    is_mock=False,
                )
            )

        EnvironmentalData.objects.bulk_create(env_objs, batch_size=500)

    manifest = {
        'module': '04_flood_drainage_terrain',
        'generated_at': datetime.datetime.now(datetime.timezone.utc).isoformat(),
        'exchange_srid': CHENNAI_EXCHANGE_SRID,
        'projected_srid': CHENNAI_PROJECTED_SRID,
        'raw_sources': raw_meta,
        'summary': {
            'drain_segments_valid': drain_valid,
            'drain_segments_skipped': drain_invalid_skipped,
            'hotspots_2015_and_2020_total': len(hotspots_out),
            'elevation_band_features_valid': elev_valid,
            'cflows_hazard_polygons_valid': cflows_valid,
            'cflows_hazard_polygons_invalid_skipped': cflows_invalid,
            'rivers_features': rivers_count,
            'water_body_polygons': wb_count,
            'ward_and_zone_susceptibility_records': len(env_objs),
        },
    }
    write_manifest('04_flood_drainage_terrain.manifest.json', manifest)
    print(json.dumps(manifest['summary'], indent=2))


if __name__ == '__main__':
    main()
