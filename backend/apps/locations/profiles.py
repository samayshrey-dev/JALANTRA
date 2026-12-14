"""Optimized PostGIS terrain, infrastructure, and separated station profile builder."""

from collections import defaultdict
import statistics
from django.contrib.gis.db.models.functions import Distance, Transform
from django.contrib.gis.geos import Point
from django.db.models import BooleanField, Case, Exists, F, OuterRef, Value, When

from apps.analytics.models import EnvironmentalData
from apps.contamination.models import WaterQualityData
from apps.flooding.views import _elevation_tier, _parse_flood_source_ref
from apps.groundwater.aliases import build_alias_analysis, resolve_station_alias
from apps.groundwater.models import GroundwaterData
from apps.locations.models import Location

WQ_PROFILE_FIELDS = (
    'ph',
    'tds_mg_l',
    'turbidity_ntu',
    'dissolved_oxygen_mg_l',
    'nitrate_mg_l',
    'fecal_coliform_cfu',
)


def _reference_point_4326(loc):
    if loc.centroid is not None:
        pt = loc.centroid.clone()
        pt.srid = pt.srid or 4326
        return pt
    if loc.boundary is not None:
        pt = loc.boundary.centroid
        pt.srid = loc.boundary.srid or 4326
        return pt
    return None


def _summarize_gw_station(loc, gw_records, alias_meta=None):
    if not gw_records:
        return None
    vals = [float(r.water_table_depth_m) for r in gw_records]
    _, fallback_canonical, _ = resolve_station_alias(loc.name)
    meta = alias_meta or {}
    latest = gw_records[-1]
    earliest = gw_records[0]
    return {
        'location_id': str(loc.id),
        'code': loc.code,
        'location_name': loc.name,
        'alias_group_id': meta.get('alias_group_id'),
        'canonical_station_name': meta.get('canonical_station_name', fallback_canonical),
        'is_aliased_group': bool(meta.get('is_aliased_group', False)),
        'spatial_resolution': latest.spatial_resolution,
        'observation_count': len(vals),
        'earliest_recorded_at': earliest.recorded_at.date().isoformat(),
        'latest_recorded_at': latest.recorded_at.date().isoformat(),
        'latest_depth_m': round(vals[-1], 2),
        'min_depth_m': round(min(vals), 2),
        'max_depth_m': round(max(vals), 2),
        'median_depth_m': round(statistics.median(vals), 2),
        'net_observed_change_m': round(vals[-1] - vals[0], 2) if len(vals) >= 2 else 0.0,
        'unit': 'm bgl',
        'dataset_name': latest.dataset_source.name if latest.dataset_source_id else None,
        'dataset_source': latest.dataset_source.source_organization if latest.dataset_source_id else None,
        'observation_only': True,
        'risk_score': None,
        'series': [
            {
                'recorded_at': r.recorded_at.date().isoformat(),
                'depth_m_bgl': round(float(r.water_table_depth_m), 2),
            }
            for r in gw_records[-36:]
        ],
    }


def _summarize_wq_station(loc, wq_records):
    if not wq_records:
        return None
    latest = wq_records[-1]
    earliest = wq_records[0]
    params = {}
    completeness = {}
    total = len(wq_records)
    for field in WQ_PROFILE_FIELDS:
        vals = [float(getattr(r, field)) for r in wq_records if getattr(r, field) is not None]
        completeness[field] = {
            'non_null_count': len(vals),
            'total_count': total,
            'completeness_pct': round((len(vals) / total) * 100.0, 1) if total else 0.0,
        }
        if vals:
            params[field] = {
                'count': len(vals),
                'min': round(min(vals), 2),
                'median': round(statistics.median(vals), 2),
                'max': round(max(vals), 2),
                'latest': round(vals[-1], 2),
            }
    ds_name = latest.dataset_source.name if latest.dataset_source_id else ''
    water_medium = 'surface_water' if 'CPCB' in ds_name.upper() else 'groundwater'
    return {
        'location_id': str(loc.id),
        'code': loc.code,
        'location_name': loc.name,
        'spatial_resolution': latest.spatial_resolution,
        'water_medium': water_medium,
        'dataset_name': ds_name or None,
        'dataset_source': latest.dataset_source.source_organization if latest.dataset_source_id else None,
        'sample_count': total,
        'earliest_sample': earliest.sampled_at.date().isoformat(),
        'latest_sample': latest.sampled_at.date().isoformat(),
        'parameters': params,
        'completeness': completeness,
        'potability_assessment_supported': False,
        'observation_only': True,
        'risk_score': None,
    }


def _find_spatial_stations_separated(loc, include_mock=False, radius_m=5000.0, limit=5):
    """Fetch inside-boundary and <=5km outside stations in batched non-N+1 PostGIS queries."""
    ref_pt = _reference_point_4326(loc)
    if ref_pt is None and loc.boundary is None:
        return {'inside_gw': [], 'inside_wq': [], 'nearby_gw': [], 'nearby_wq': []}

    base_qs = Location.objects.filter(
        city__iexact=loc.city,
        location_type='station',
        centroid__isnull=False,
    )
    has_real = base_qs.filter(is_mock=False).exists()
    if not include_mock and has_real:
        base_qs = base_qs.filter(is_mock=False)
    elif include_mock and loc.is_mock:
        base_qs = base_qs.filter(is_mock=True)

    if loc.boundary is not None:
        base_qs = base_qs.annotate(
            is_inside=Case(
                When(centroid__within=loc.boundary, then=Value(True)),
                default=Value(False),
                output_field=BooleanField(),
            )
        )
    else:
        base_qs = base_qs.annotate(is_inside=Value(False, output_field=BooleanField()))

    if ref_pt is not None:
        ref_utm = Point(ref_pt.x, ref_pt.y, srid=4326)
        ref_utm.transform(32644)
        base_qs = base_qs.annotate(dist_m=Distance(Transform(F('centroid'), 32644), ref_utm)).order_by(
            '-is_inside', 'dist_m'
        )
    else:
        base_qs = base_qs.order_by('-is_inside', 'name')

    gw_exists = Exists(
        GroundwaterData.objects.filter(
            location_id=OuterRef('pk'),
            **({'is_mock': False} if (not include_mock and has_real) else ({'is_mock': loc.is_mock} if include_mock else {})),
        )
    )
    wq_exists = Exists(
        WaterQualityData.objects.filter(
            location_id=OuterRef('pk'),
            **({'is_mock': False} if (not include_mock and has_real) else ({'is_mock': loc.is_mock} if include_mock else {})),
        )
    )

    # Single Exists semi-join query each (no JOIN + DISTINCT ORDER BY collision in PostGIS)
    gw_candidates = list(base_qs.filter(gw_exists)[: limit * 4])
    wq_candidates = list(base_qs.filter(wq_exists)[: limit * 4])

    def _split_buckets(candidates):
        inside, nearby = [], []
        for st in candidates:
            d_m = st.dist_m.m if getattr(st, 'dist_m', None) is not None else None
            dist_km = round(d_m / 1000.0, 2) if d_m is not None else 0.0
            if getattr(st, 'is_inside', False):
                if len(inside) < limit:
                    inside.append((st, 'inside_ward', dist_km))
            elif d_m is not None and d_m <= radius_m:
                if len(nearby) < limit:
                    nearby.append((st, 'nearby_within_5km', dist_km))
        return inside, nearby

    inside_gw_meta, nearby_gw_meta = _split_buckets(gw_candidates)
    inside_wq_meta, nearby_wq_meta = _split_buckets(wq_candidates)

    gw_ids = [st.id for st, _, _ in (inside_gw_meta + nearby_gw_meta)]
    wq_ids = [st.id for st, _, _ in (inside_wq_meta + nearby_wq_meta)]

    # 1 batched query for all GW observations + 1 batched query for all WQ observations (zero N+1)
    gw_by_loc = defaultdict(list)
    if gw_ids:
        gw_qs = GroundwaterData.objects.select_related('location', 'dataset_source').filter(
            location_id__in=gw_ids
        )
        if not include_mock and has_real:
            gw_qs = gw_qs.filter(is_mock=False)
        elif include_mock:
            gw_qs = gw_qs.filter(is_mock=loc.is_mock)
        for rec in gw_qs.order_by('location_id', 'recorded_at'):
            gw_by_loc[rec.location_id].append(rec)

    wq_by_loc = defaultdict(list)
    if wq_ids:
        wq_qs = WaterQualityData.objects.select_related('dataset_source').filter(
            location_id__in=wq_ids
        )
        if not include_mock and has_real:
            wq_qs = wq_qs.filter(is_mock=False)
        elif include_mock:
            wq_qs = wq_qs.filter(is_mock=loc.is_mock)
        for rec in wq_qs.order_by('location_id', 'sampled_at'):
            wq_by_loc[rec.location_id].append(rec)

    def _hydrate_gw(pairs):
        items = []
        for st, rel, dist_km in pairs:
            summary = _summarize_gw_station(st, gw_by_loc.get(st.id, []))
            if summary:
                summary['spatial_relation'] = rel
                summary['distance_km'] = dist_km
                summary['resolution_note'] = (
                    'Point observation inside ward boundary; not a ward-wide mean.'
                    if rel == 'inside_ward'
                    else 'Point observation OUTSIDE ward boundary (within 5 km); never treated as a ward value.'
                )
                items.append(summary)
        return items

    def _hydrate_wq(pairs):
        items = []
        for st, rel, dist_km in pairs:
            summary = _summarize_wq_station(st, wq_by_loc.get(st.id, []))
            if summary:
                summary['spatial_relation'] = rel
                summary['distance_km'] = dist_km
                summary['resolution_note'] = (
                    'Point water-quality sample inside ward boundary; not a ward-wide average.'
                    if rel == 'inside_ward'
                    else 'Point water-quality station OUTSIDE ward boundary (within 5 km); never treated as a ward value.'
                )
                items.append(summary)
        return items

    return {
        'inside_gw': _hydrate_gw(inside_gw_meta),
        'inside_wq': _hydrate_wq(inside_wq_meta),
        'nearby_gw': _hydrate_gw(nearby_gw_meta),
        'nearby_wq': _hydrate_wq(nearby_wq_meta),
    }


def build_location_profile(loc, include_mock=False):
    """Build PostGIS terrain, drainage, susceptibility, and separated station profile."""
    area_km2 = float(loc.area_sq_km) if loc.area_sq_km is not None else None
    elev_m = float(loc.elevation_m) if loc.elevation_m is not None else None

    env_qs = EnvironmentalData.objects.select_related('dataset_source').filter(
        location=loc,
        drainage_capacity_index__isnull=False,
    )
    if not include_mock and env_qs.filter(is_mock=False).exists():
        env_qs = env_qs.filter(is_mock=False)
    flood_env = env_qs.order_by('-recorded_at').first()

    terrain_and_infrastructure = None
    if flood_env:
        parsed = _parse_flood_source_ref(flood_env.source_reference, area_km2)
        terrain_and_infrastructure = {
            'spatial_resolution': flood_env.spatial_resolution,
            'recorded_at': flood_env.recorded_at.date().isoformat(),
            'area_sq_km': round(area_km2, 3) if area_km2 is not None else None,
            'elevation_m': elev_m,
            'elevation_tier': _elevation_tier(elev_m),
            'slope_deg': float(flood_env.slope_deg) if flood_env.slope_deg is not None else None,
            'drainage_capacity_index': float(flood_env.drainage_capacity_index),
            'drain_segments_count': parsed.get('drain_segments_count'),
            'drain_length_km': parsed.get('drain_length_km'),
            'drainage_density_km_per_sq_km': parsed.get('drainage_density_km_per_sq_km'),
            'cflows_high_hazard_sq_km': parsed.get('cflows_high_hazard_sq_km'),
            'cflows_hazard_overlap_pct': parsed.get('cflows_hazard_overlap_pct'),
            'historical_hotspot_count': parsed.get('historical_hotspot_count'),
            'source_reference': flood_env.source_reference,
            'is_real_time_forecast': False,
            'observation_only': True,
            'risk_score': None,
            'provenance': {
                'source': flood_env.dataset_source.source_organization,
                'date': str(flood_env.dataset_source.dataset_date),
                'licence': flood_env.dataset_source.licence,
            },
        }

    gw_station_summary = None
    wq_station_summary = None
    station_buckets = {'inside_gw': [], 'inside_wq': [], 'nearby_gw': [], 'nearby_wq': []}

    if loc.location_type == 'station':
        gw_recs = list(
            GroundwaterData.objects.select_related('location', 'dataset_source')
            .filter(location=loc, is_mock=loc.is_mock)
            .order_by('recorded_at')
        )
        if gw_recs:
            _, _, st_meta = build_alias_analysis(gw_recs)
            gw_station_summary = _summarize_gw_station(loc, gw_recs, st_meta.get(str(loc.id)))

        wq_recs = list(
            WaterQualityData.objects.select_related('dataset_source')
            .filter(location=loc, is_mock=loc.is_mock)
            .order_by('sampled_at')
        )
        wq_station_summary = _summarize_wq_station(loc, wq_recs)
    elif loc.location_type in ('ward', 'zone'):
        station_buckets = _find_spatial_stations_separated(loc, include_mock=include_mock)

    child_wards_count = (
        loc.children.filter(location_type='ward', is_mock=loc.is_mock).count()
        if loc.location_type in ('zone', 'city')
        else 0
    )

    return {
        'location': {
            'id': str(loc.id),
            'code': loc.code,
            'name': loc.name,
            'location_type': loc.location_type,
            'city': loc.city,
            'state': loc.state,
            'country': loc.country,
            'area_sq_km': round(area_km2, 3) if area_km2 is not None else None,
            'elevation_m': elev_m,
            'elevation_tier': _elevation_tier(elev_m),
            'population': loc.population,
            'has_geometry': bool(loc.boundary is not None or loc.centroid is not None),
            'supported_modules': loc.supported_modules or [],
            'is_mock': loc.is_mock,
            'parent': (
                {
                    'id': str(loc.parent.id),
                    'code': loc.parent.code,
                    'name': loc.parent.name,
                    'location_type': loc.parent.location_type,
                }
                if loc.parent_id
                else None
            ),
            'child_wards_count': child_wards_count,
            'dataset_source': loc.dataset_source.source_organization if loc.dataset_source_id else None,
            'dataset_date': str(loc.dataset_source.dataset_date) if loc.dataset_source_id else None,
            'licence': loc.dataset_source.licence if loc.dataset_source_id else None,
        },
        'terrain_and_infrastructure': terrain_and_infrastructure,
        'groundwater_station': gw_station_summary,
        'water_quality_station': wq_station_summary,
        'monitoring_stations': {
            'spatial_resolution': 'station',
            'ward_average_computed': False,
            'disclaimer': (
                'Point monitoring readings only. Stations inside the ward boundary are explicitly '
                'separated from nearby outside stations (<= 5 km), which are never treated as ward averages.'
            ),
            'inside_ward': {
                'groundwater': station_buckets['inside_gw'],
                'water_quality': station_buckets['inside_wq'],
            },
            'nearby_within_5km': {
                'search_radius_km': 5.0,
                'groundwater': station_buckets['nearby_gw'],
                'water_quality': station_buckets['nearby_wq'],
            },
        },
        'scarcity_resolution_notice': {
            'ward_level_available': False,
            'applicable_resolution': 'city',
            'note': 'Water supply and six-reservoir storage are measured strictly at city macro resolution. Ward-level demand is not fabricated.',
        },
        'limitations': [
            'Flood terrain and SWD metrics represent static susceptibility factors, not real-time flood forecasting.',
            'Groundwater and water-quality stations are point observations tagged at station resolution; nearby <= 5 km stations lie outside the ward.',
            'Water scarcity metrics remain strictly city/six-reservoir macro resolution.',
            'Drinking-water potability is never inferred without validated full laboratory evidence.',
        ],
        'is_mock': loc.is_mock,
        'data_source': 'mock' if loc.is_mock else (loc.dataset_source.source_organization if loc.dataset_source_id else 'database'),
    }
