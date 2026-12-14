"""PostGIS-backed location terrain, infrastructure, and monitoring-station profile builder."""

import statistics
from django.contrib.gis.db.models.functions import Distance, Transform
from django.contrib.gis.geos import Point
from django.db.models import F

from apps.analytics.models import EnvironmentalData
from apps.contamination.models import WaterQualityData
from apps.flooding.views import _elevation_tier, _parse_flood_source_ref
from apps.groundwater.aliases import resolve_station_alias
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


def _summarize_gw_station(loc, gw_records):
    if not gw_records:
        return None
    vals = [float(r.water_table_depth_m) for r in gw_records]
    alias_id, canonical_name, is_curated = resolve_station_alias(loc.name)
    latest = gw_records[-1]
    earliest = gw_records[0]
    return {
        'location_id': str(loc.id),
        'code': loc.code,
        'location_name': loc.name,
        'alias_group_id': alias_id,
        'canonical_station_name': canonical_name,
        'is_curated_alias': is_curated,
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
    return {
        'location_id': str(loc.id),
        'code': loc.code,
        'location_name': loc.name,
        'spatial_resolution': latest.spatial_resolution,
        'dataset_name': latest.dataset_source.name if latest.dataset_source_id else None,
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


def _find_spatial_stations(loc, module_kind, include_mock=False, radius_m=5000.0, limit=5):
    """Find stations inside boundary or nearest within radius_m via EPSG:32644 distance."""
    rel_filter = {'groundwater_records__isnull': False} if module_kind == 'groundwater' else {'water_quality_records__isnull': False}
    qs = Location.objects.filter(
        city__iexact=loc.city,
        location_type='station',
        centroid__isnull=False,
        **rel_filter,
    ).distinct()

    if not include_mock and qs.filter(is_mock=False).exists():
        qs = qs.filter(is_mock=False)
    elif include_mock and loc.is_mock:
        qs = qs.filter(is_mock=True)

    ref_pt = _reference_point_4326(loc)
    matched = []
    seen_ids = set()

    if loc.boundary is not None:
        inside_qs = qs.filter(centroid__intersects=loc.boundary)
        if ref_pt is not None:
            ref_utm = Point(ref_pt.x, ref_pt.y, srid=4326)
            ref_utm.transform(32644)
            inside_qs = inside_qs.annotate(dist_m=Distance(Transform(F('centroid'), 32644), ref_utm)).order_by('dist_m')
        for st in inside_qs[:limit]:
            dist_m = getattr(st, 'dist_m', None)
            dist_km = round(dist_m.m / 1000.0, 2) if dist_m is not None else 0.0
            seen_ids.add(st.id)
            matched.append((st, 'inside_boundary', dist_km))

    if ref_pt is not None and len(matched) < limit:
        ref_utm = Point(ref_pt.x, ref_pt.y, srid=4326)
        ref_utm.transform(32644)
        nearby_qs = (
            qs.exclude(id__in=seen_ids)
            .annotate(dist_m=Distance(Transform(F('centroid'), 32644), ref_utm))
            .order_by('dist_m')
        )
        for st in nearby_qs[: limit * 2]:
            d_m = st.dist_m.m if st.dist_m is not None else None
            if d_m is not None and d_m <= radius_m:
                matched.append((st, 'nearby_within_5km', round(d_m / 1000.0, 2)))
            if len(matched) >= limit:
                break

    out = []
    for st, spatial_rel, dist_km in matched:
        if module_kind == 'groundwater':
            gw_recs = list(
                GroundwaterData.objects.select_related('dataset_source')
                .filter(location=st, is_mock=st.is_mock)
                .order_by('recorded_at')
            )
            summary = _summarize_gw_station(st, gw_recs)
        else:
            wq_recs = list(
                WaterQualityData.objects.select_related('dataset_source')
                .filter(location=st, is_mock=st.is_mock)
                .order_by('sampled_at')
            )
            summary = _summarize_wq_station(st, wq_recs)
        if summary:
            summary['spatial_relation'] = spatial_rel
            summary['distance_km'] = dist_km
            summary['resolution_note'] = 'Point monitoring station only; not a ward-wide mean.'
            out.append(summary)
    return out


def build_location_profile(loc, include_mock=False):
    """Build complete PostGIS terrain, drainage, flood susceptibility, and monitoring profile."""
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
    nearby_gw = []
    nearby_wq = []

    if loc.location_type == 'station':
        gw_recs = list(
            GroundwaterData.objects.select_related('dataset_source')
            .filter(location=loc, is_mock=loc.is_mock)
            .order_by('recorded_at')
        )
        gw_station_summary = _summarize_gw_station(loc, gw_recs)

        wq_recs = list(
            WaterQualityData.objects.select_related('dataset_source')
            .filter(location=loc, is_mock=loc.is_mock)
            .order_by('sampled_at')
        )
        wq_station_summary = _summarize_wq_station(loc, wq_recs)
    elif loc.location_type in ('ward', 'zone'):
        nearby_gw = _find_spatial_stations(loc, 'groundwater', include_mock=include_mock)
        nearby_wq = _find_spatial_stations(loc, 'contamination', include_mock=include_mock)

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
        'nearby_monitoring_stations': {
            'spatial_resolution': 'station',
            'search_radius_km': 5.0,
            'note': 'Monitoring stations inside boundary or within 5 km (EPSG:32644 geodesic distance). Point observations do not represent full ward averages.',
            'groundwater': nearby_gw,
            'water_quality': nearby_wq,
        },
        'scarcity_resolution_notice': {
            'ward_level_available': False,
            'applicable_resolution': 'city',
            'note': 'Water supply and six-reservoir storage are measured strictly at city macro resolution. Ward-level demand is not fabricated.',
        },
        'limitations': [
            'Flood terrain and SWD metrics represent static susceptibility factors, not real-time flood forecasting.',
            'Groundwater and water-quality stations are point observations tagged at station resolution.',
            'Water scarcity metrics remain strictly city/six-reservoir macro resolution.',
            'Drinking-water potability is never inferred without validated full laboratory evidence.',
        ],
        'is_mock': loc.is_mock,
        'data_source': 'mock' if loc.is_mock else (loc.dataset_source.source_organization if loc.dataset_source_id else 'database'),
    }
