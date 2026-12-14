import csv
import datetime
import io
import json
import logging
from collections import OrderedDict
from pathlib import Path
from django.conf import settings
from django.db.models import Count, Q
from django.http import HttpResponse
from django.utils import timezone
from rest_framework import serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.alerts.models import Alert
from apps.alerts.serializers import AlertSerializer
from apps.contamination.models import WaterQualityData
from apps.groundwater.models import GroundwaterData
from apps.locations.geo_utils import annotate_readonly_geojson
from apps.locations.models import DatasetSource, Location
from apps.locations.profiles import build_location_profile
from apps.locations.views import DatasetSourceListView
from apps.ml_engine.models import Prediction
from apps.ml_engine.serializers import PredictionSerializer
from jalnetra_backend.exceptions import api_error_response
from jalnetra_backend.risk_bands import get_risk_band_scale_metadata
from jalnetra_backend.validators import (
    ALLOWED_LOCATION_TYPES,
    ALLOWED_MAP_MODULES,
    ALLOWED_MODULES,
    ALLOWED_REPORT_TYPES,
    validate_bool_param,
    validate_date_range,
    validate_enum_param,
    validate_uuid_param,
)
from .models import EnvironmentalData

logger = logging.getLogger('jalnetra.analytics')

STATIC_GIS_OVERLAYS = {
    'hotspots': {
        'filename': 'chennai_flood_hotspots_combined_4326.geojson',
        'spatial_resolution': 'point_observation',
        'dataset_source': 'GCC 2015 & 2020 Flood Hotspots',
    },
    'rivers': {
        'filename': 'chennai_rivers_4326.geojson',
        'spatial_resolution': 'waterway_line',
        'dataset_source': 'OpenStreetMap Chennai Waterways',
    },
    'gwr_blocks': {
        'filename': 'chennai_gwr_blocks_4326.geojson',
        'spatial_resolution': 'block',
        'dataset_source': 'CGWB / TN SW GW Ground Water Resource Blocks',
    },
}


def _load_static_overlay_features(module_key):
    """Safely load verified EPSG:4326 static GIS overlay GeoJSON from configured path candidates."""
    meta = STATIC_GIS_OVERLAYS[module_key]
    filename = meta['filename']
    candidates = []
    custom_dir = settings.JALNETRA_CONFIG.get('GIS_PROCESSED_DIR')
    if custom_dir:
        candidates.append(Path(custom_dir) / filename)
    candidates.append(Path('/gis_data/processed') / filename)
    candidates.append(Path(settings.BASE_DIR).parent / 'gis_data' / 'processed' / filename)

    for path in candidates:
        if path.exists():
            try:
                doc = json.loads(path.read_text(encoding='utf-8'))
            except (OSError, ValueError) as exc:
                logger.warning('Malformed GIS overlay %s: %s', path, exc)
                return []
            features = doc.get('features', []) if isinstance(doc, dict) else []
            for feat in features:
                props = feat.setdefault('properties', {})
                props['is_mock'] = False
                props['spatial_resolution'] = meta['spatial_resolution']
                props['dataset_source'] = meta['dataset_source']
                props['observation_only'] = True
                props['risk_score'] = None
            return features
    return []


class DashboardAnalyticsView(APIView):
    """Unified synthesis endpoint isolating verified Chennai datasets and descriptive metrics."""

    def get(self, request):
        city = request.query_params.get('city', settings.JALNETRA_CONFIG['DEFAULT_STUDY_CITY'])
        include_mock = validate_bool_param(
            request.query_params.get('include_mock'), 'include_mock', default=False
        )

        has_real = Location.objects.filter(city__iexact=city, is_mock=False).exists()
        locations_qs = Location.objects.filter(city__iexact=city)
        if not include_mock and has_real:
            locations_qs = locations_qs.filter(is_mock=False)

        alerts_qs = (
            Alert.objects.select_related('location', 'acknowledged_by', 'prediction__model_version')
            .prefetch_related('audit_logs__actor')
            .filter(location__city__iexact=city)
        )
        if not include_mock and (has_real or alerts_qs.filter(is_mock=False).exists()):
            alerts_qs = alerts_qs.filter(is_mock=False)

        preds_qs = Prediction.objects.select_related('location', 'model_version').filter(
            location__city__iexact=city
        )
        if not include_mock and (has_real or preds_qs.filter(is_mock=False).exists()):
            preds_qs = preds_qs.filter(is_mock=False)

        gw_qs = GroundwaterData.objects.filter(location__city__iexact=city)
        if not include_mock and (has_real or gw_qs.filter(is_mock=False).exists()):
            gw_qs = gw_qs.filter(is_mock=False)
        gw_latest = gw_qs.order_by('-recorded_at').first()
        gw_recent_24 = list(gw_qs.order_by('-recorded_at')[:24])
        gw_recent_24.reverse()

        env_qs = EnvironmentalData.objects.select_related('location').filter(location__city__iexact=city)
        if not include_mock and (has_real or env_qs.filter(is_mock=False).exists()):
            env_qs = env_qs.filter(is_mock=False)

        sc_qs = env_qs.filter(water_supply_mld__isnull=False, water_demand_mld__isnull=False)
        sc_latest = sc_qs.order_by('-recorded_at').first()
        sc_recent_12 = list(sc_qs.order_by('-recorded_at')[:12])
        sc_recent_12.reverse()

        fl_qs = env_qs.filter(drainage_capacity_index__isnull=False)
        fl_count = fl_qs.count()
        fl_sample = fl_qs.order_by('-recorded_at').first()

        wq_qs = WaterQualityData.objects.filter(location__city__iexact=city)
        if not include_mock and (has_real or wq_qs.filter(is_mock=False).exists()):
            wq_qs = wq_qs.filter(is_mock=False)
        wq_tds_sample = wq_qs.filter(tds_mg_l__isnull=False).order_by('-sampled_at').first()

        latest_preds = {
            mod: preds_qs.filter(module=mod).first()
            for mod in ('groundwater', 'scarcity', 'flooding', 'contamination')
        }

        gw_metric = f'{float(gw_latest.water_table_depth_m):.2f} m bgl' if gw_latest else 'N/A'
        if sc_latest:
            sup = float(sc_latest.water_supply_mld)
            dem = float(sc_latest.water_demand_mld)
            sc_metric = f'{sup:g} vs {dem:g} MLD'
        else:
            sc_metric = 'N/A'
        fl_metric = f'{fl_count} wards/zones' if fl_sample else 'N/A'
        wq_metric = f'{float(wq_tds_sample.tds_mg_l):.0f} mg/L TDS' if wq_tds_sample else 'N/A'

        def _module_status(mod_key, title, metric, default_res):
            pred = latest_preds.get(mod_key)
            return {
                'title': title,
                'metric': metric,
                'risk_score': float(pred.risk_score) if pred else None,
                'risk_level': pred.risk_level if pred else None,
                'observation_only': pred is None,
                'spatial_resolution': default_res,
            }

        module_statuses = {
            'groundwater': _module_status(
                'groundwater',
                'Groundwater Depletion',
                gw_metric,
                gw_latest.spatial_resolution if gw_latest else 'station',
            ),
            'scarcity': _module_status(
                'scarcity',
                'Water Scarcity',
                sc_metric,
                sc_latest.spatial_resolution if sc_latest else 'city',
            ),
            'flooding': _module_status(
                'flooding',
                'Flood Susceptibility',
                fl_metric,
                'ward' if has_real else 'zone',
            ),
            'contamination': _module_status(
                'contamination',
                'Water Contamination',
                wq_metric,
                'station',
            ),
        }

        gw_buckets = OrderedDict()
        for rec in gw_recent_24:
            m = rec.recorded_at.strftime('%b %y') if not rec.is_mock else rec.recorded_at.strftime('%b')
            gw_buckets[m] = {'month': m, 'depth_m_bgl': round(float(rec.water_table_depth_m), 2)}

        sc_buckets = OrderedDict()
        for rec in sc_recent_12:
            m = rec.recorded_at.strftime('%d %b %y') if not rec.is_mock else rec.recorded_at.strftime('%b')
            supply = float(rec.water_supply_mld)
            demand = float(rec.water_demand_mld)
            sc_buckets[m] = {
                'period': m,
                'supply_mld': round(supply, 2),
                'demand_mld': round(demand, 2),
                'gap_mld': round(max(0.0, demand - supply), 2),
            }

        # Group strictly persisted ML Predictions (never fabricate from observation scores)
        counts = {'low': 0, 'moderate': 0, 'high': 0, 'critical': 0}
        for row in preds_qs.values('risk_level').annotate(c=Count('id')):
            if row['risk_level'] in counts:
                counts[row['risk_level']] = row['c']

        recent_alerts = list(alerts_qs[:3])
        recent_predictions = list(preds_qs[:4])
        source = DatasetSource.objects.filter(is_mock=not has_real).first() or DatasetSource.objects.first()

        return Response(
            {
                'study_city': city,
                'study_region': settings.JALNETRA_CONFIG['DEFAULT_STUDY_REGION'],
                'reference_authority': settings.JALNETRA_CONFIG['DEFAULT_ADMIN_AUTHORITY'],
                'is_mock': not has_real,
                'data_source': 'database' if has_real else 'mock',
                'provenance': {
                    'source': source.source_organization if source else 'JALNETRA PostGIS',
                    'date': str(source.dataset_date) if source else '',
                    'licence': source.licence if source else '',
                },
                'risk_band_scale': get_risk_band_scale_metadata(),
                'summary': {
                    'locations_monitored': locations_qs.count(),
                    'active_alerts': alerts_qs.filter(status='active').count(),
                    'module_coverage': {
                        k: {
                            'resolution': v['spatial_resolution'],
                            'latest_risk_level': v['risk_level'],
                            'observation_only': v['observation_only'],
                        }
                        for k, v in module_statuses.items()
                    },
                    'module_statuses': module_statuses,
                },
                'groundwater_trend': list(gw_buckets.values()),
                'supply_demand_trend': list(sc_buckets.values()),
                'risk_distribution': [
                    {'band': 'Low (0.00–0.29)', 'count': counts['low'], 'key': 'low'},
                    {'band': 'Moderate (0.30–0.49)', 'count': counts['moderate'], 'key': 'moderate'},
                    {'band': 'High (0.50–0.74)', 'count': counts['high'], 'key': 'high'},
                    {'band': 'Critical (0.75–1.00)', 'count': counts['critical'], 'key': 'critical'},
                ],
                'recent_alerts': AlertSerializer(recent_alerts, many=True).data,
                'recent_predictions': PredictionSerializer(recent_predictions, many=True).data,
            }
        )


class RiskMapGeoJSONView(APIView):
    """Unified RFC 7946 EPSG:4326 GeoJSON overlay using PostGIS batching and read-only simplification."""

    def get(self, request):
        city = request.query_params.get('city', settings.JALNETRA_CONFIG['DEFAULT_STUDY_CITY'])
        module = (
            validate_enum_param(
                request.query_params.get('module'),
                ALLOWED_MAP_MODULES,
                field_name='module',
            )
            or 'flooding'
        )
        location_type = validate_enum_param(
            request.query_params.get('location_type'),
            ALLOWED_LOCATION_TYPES,
            field_name='location_type',
            allow_all=True,
        )
        parent_id = validate_uuid_param(request.query_params.get('parent_id'), 'parent_id')
        include_mock = validate_bool_param(
            request.query_params.get('include_mock'), 'include_mock', default=False
        )
        simplify = validate_bool_param(
            request.query_params.get('simplify'), 'simplify', default=True
        )

        # Static verified overlay GeoJSON layers (2015/2020 flood hotspots, OSM rivers, GWR blocks)
        if module in STATIC_GIS_OVERLAYS:
            return Response(
                {
                    'type': 'FeatureCollection',
                    'crs': settings.JALNETRA_CONFIG['DEFAULT_GEOJSON_CRS'],
                    'study_city': city,
                    'module': module,
                    'is_mock': False,
                    'features': _load_static_overlay_features(module),
                }
            )

        qs = (
            Location.objects.select_related('dataset_source')
            .filter(city__iexact=city)
            .filter(Q(boundary__isnull=False) | Q(centroid__isnull=False))
        )
        has_real = qs.filter(is_mock=False).exists()
        if not include_mock and has_real:
            qs = qs.filter(is_mock=False)

        if parent_id:
            qs = qs.filter(parent_id=parent_id)
            if not location_type or location_type == 'all':
                qs = qs.filter(location_type='ward')
        elif location_type and location_type != 'all':
            qs = qs.filter(location_type=location_type)
        elif has_real:
            if module == 'groundwater':
                qs = qs.filter(location_type='station', supported_modules__contains=['groundwater'])
            elif module == 'contamination':
                qs = qs.filter(location_type='station', supported_modules__contains=['contamination'])
            elif module == 'flooding':
                qs = qs.filter(location_type='zone')
            elif module == 'scarcity':
                qs = qs.filter(location_type='city')

        qs = annotate_readonly_geojson(qs.defer('boundary', 'centroid'), simplify=simplify)
        locs = list(qs)
        loc_ids = [loc.id for loc in locs]

        # Batch fetch latest measurements and ML predictions via PostgreSQL DISTINCT ON (eliminates N+1 loops)
        gw_by_loc = {}
        wq_by_loc = {}
        env_fl_by_loc = {}
        env_sc_by_loc = {}
        pred_by_loc = {}

        if loc_ids:
            if module in ('groundwater', 'all'):
                gw_qs = GroundwaterData.objects.filter(location_id__in=loc_ids)
                if not include_mock and has_real:
                    gw_qs = gw_qs.filter(is_mock=False)
                gw_by_loc = {
                    r.location_id: r
                    for r in gw_qs.order_by('location_id', '-recorded_at').distinct('location_id')
                }

            if module in ('contamination', 'all'):
                wq_qs = WaterQualityData.objects.filter(location_id__in=loc_ids)
                if not include_mock and has_real:
                    wq_qs = wq_qs.filter(is_mock=False)
                wq_by_loc = {
                    r.location_id: r
                    for r in wq_qs.order_by('location_id', '-sampled_at').distinct('location_id')
                }

            if module in ('flooding', 'all'):
                fl_qs = EnvironmentalData.objects.filter(
                    location_id__in=loc_ids,
                    drainage_capacity_index__isnull=False,
                )
                if not include_mock and has_real:
                    fl_qs = fl_qs.filter(is_mock=False)
                env_fl_by_loc = {
                    r.location_id: r
                    for r in fl_qs.order_by('location_id', '-recorded_at').distinct('location_id')
                }

            if module in ('scarcity', 'all'):
                sc_qs = EnvironmentalData.objects.filter(
                    location_id__in=loc_ids,
                    water_supply_mld__isnull=False,
                )
                if not include_mock and has_real:
                    sc_qs = sc_qs.filter(is_mock=False)
                env_sc_by_loc = {
                    r.location_id: r
                    for r in sc_qs.order_by('location_id', '-recorded_at').distinct('location_id')
                }

            pred_qs = Prediction.objects.filter(location_id__in=loc_ids)
            if module != 'all':
                pred_qs = pred_qs.filter(module=module)
            if not include_mock and has_real:
                pred_qs = pred_qs.filter(is_mock=False)
            pred_by_loc = {
                p.location_id: p
                for p in pred_qs.order_by('location_id', '-created_at').distinct('location_id')
            }

        features = []
        for loc in locs:
            if not loc.geojson_str:
                continue

            metric_label = None
            res = loc.location_type

            if module == 'groundwater' and loc.id in gw_by_loc:
                gw = gw_by_loc[loc.id]
                metric_label = f'{float(gw.water_table_depth_m):.2f} m bgl ({gw.recorded_at:%Y-%m-%d})'
                res = gw.spatial_resolution
            elif module == 'contamination' and loc.id in wq_by_loc:
                wq = wq_by_loc[loc.id]
                parts = []
                if wq.tds_mg_l is not None:
                    parts.append(f'TDS {float(wq.tds_mg_l):.0f} mg/L')
                if wq.ph is not None:
                    parts.append(f'pH {float(wq.ph):.1f}')
                if wq.nitrate_mg_l is not None:
                    parts.append(f'NO3 {float(wq.nitrate_mg_l):.1f} mg/L')
                metric_label = (', '.join(parts) + f' ({wq.sampled_at:%Y-%m-%d})') if parts else f'Sampled {wq.sampled_at:%Y-%m-%d}'
                res = wq.spatial_resolution
            elif module == 'flooding' and loc.id in env_fl_by_loc:
                env = env_fl_by_loc[loc.id]
                drain = float(env.drainage_capacity_index)
                elev = float(loc.elevation_m) if loc.elevation_m is not None else None
                elev_str = f'Elev {elev:.1f}m' if elev is not None else 'Elev N/A'
                metric_label = f'Drain idx {drain:.2f} | {elev_str}'
                res = env.spatial_resolution
            elif module == 'scarcity' and loc.id in env_sc_by_loc:
                env = env_sc_by_loc[loc.id]
                sup = float(env.water_supply_mld)
                dem = float(env.water_demand_mld)
                metric_label = f'Reservoir outflow {sup:g} MLD vs City 2027 ref {dem:g} MLD'
                res = env.spatial_resolution

            latest_pred = pred_by_loc.get(loc.id)
            score = float(latest_pred.risk_score) if latest_pred else None
            risk_level = latest_pred.risk_level if latest_pred else None
            if latest_pred:
                res = latest_pred.analysis_resolution

            features.append(
                {
                    'type': 'Feature',
                    'id': str(loc.id),
                    'geometry': json.loads(loc.geojson_str),
                    'properties': {
                        'location_id': str(loc.id),
                        'code': loc.code,
                        'name': loc.name,
                        'location_type': loc.location_type,
                        'module': module,
                        'analysis_resolution': res,
                        'elevation_m': float(loc.elevation_m) if loc.elevation_m is not None else None,
                        'area_sq_km': float(loc.area_sq_km) if loc.area_sq_km is not None else None,
                        'metric_label': metric_label,
                        'risk_score': score,
                        'risk_level': risk_level,
                        'observation_only': latest_pred is None,
                        'confidence_score': float(latest_pred.confidence_score) if (latest_pred and latest_pred.confidence_score is not None) else None,
                        'dataset_source': loc.dataset_source.source_organization if loc.dataset_source_id else None,
                        'dataset_date': str(loc.dataset_source.dataset_date) if loc.dataset_source_id else None,
                        'is_mock': loc.is_mock,
                    },
                }
            )

        return Response(
            {
                'type': 'FeatureCollection',
                'crs': settings.JALNETRA_CONFIG['DEFAULT_GEOJSON_CRS'],
                'study_city': city,
                'module': module,
                'simplified_topology': simplify,
                'is_mock': any(f['properties']['is_mock'] for f in features),
                'features': features,
            }
        )


def _baseline_for_prediction(pred):
    loc = pred.location
    if pred.module == 'groundwater':
        gw = GroundwaterData.objects.filter(location=loc).order_by('-recorded_at').first()
        return f'{float(gw.water_table_depth_m):.1f} m bgl' if gw else 'N/A'
    if pred.module == 'scarcity':
        env = EnvironmentalData.objects.filter(
            location=loc, water_supply_mld__isnull=False, water_demand_mld__isnull=False
        ).order_by('-recorded_at').first()
        if env:
            gap = max(0.0, float(env.water_demand_mld) - float(env.water_supply_mld))
            return f'{gap:g} MLD gap'
        return 'N/A'
    if pred.module == 'flooding':
        env = EnvironmentalData.objects.filter(
            location=loc, drainage_capacity_index__isnull=False
        ).order_by('-recorded_at').first()
        return f'drainage {float(env.drainage_capacity_index):.2f}' if env else 'N/A'
    wq = WaterQualityData.objects.filter(location=loc).order_by('-sampled_at').first()
    return f'{float(wq.tds_mg_l):.0f} mg/L TDS' if (wq and wq.tds_mg_l is not None) else 'N/A'


class AnalyticsProvenanceView(DatasetSourceListView):
    """Complete DatasetSource provenance registry endpoint under /api/v1/analytics/provenance/."""


def _parse_iso_date(val):
    if not val:
        return None
    try:
        return datetime.date.fromisoformat(str(val)[:10])
    except ValueError:
        return None


def _periods_comparable(start_a, end_a, start_b, end_b, max_gap_days=365, max_end_divergence_days=730):
    """Check whether two observation windows overlap with aligned currency (no multi-year tail skew)."""
    sa, ea = _parse_iso_date(start_a), _parse_iso_date(end_a)
    sb, eb = _parse_iso_date(start_b), _parse_iso_date(end_b)
    if not sa or not ea or not sb or not eb:
        return False, 'Observation period bounds are missing for one or both locations.'
    end_diff = abs((ea - eb).days)
    if end_diff > max_end_divergence_days:
        return (
            False,
            f'Observation windows terminate {end_diff} days apart ({sa}..{ea} vs {sb}..{eb}); multi-year period skew prevents direct delta.',
        )
    if max(sa, sb) <= min(ea, eb):
        return True, None
    gap_days = abs((max(sa, sb) - min(ea, eb)).days)
    if gap_days <= max_gap_days:
        return True, None
    return (
        False,
        f'Disjoint observation windows ({sa}..{ea} vs {sb}..{eb}, gap {gap_days} days > {max_gap_days}d).',
    )


def _build_metric_delta(key, label, unit, val_a, val_b, period_a=None, period_b=None):
    if val_a is None and val_b is None:
        return None
    if val_a is None or val_b is None:
        return None
    delta = round(float(val_b) - float(val_a), 3)
    return {
        'key': key,
        'label': label,
        'unit': unit,
        'value_a': val_a,
        'value_b': val_b,
        'delta_b_minus_a': delta,
        'period_a': period_a,
        'period_b': period_b,
    }


class LocationCompareView(APIView):
    """Side-by-side comparison enforcing spatial resolution, unit, medium, and period compatibility."""

    def get(self, request):
        raw_a = request.query_params.get('location_a')
        raw_b = request.query_params.get('location_b')
        missing = {}
        if not raw_a:
            missing['location_a'] = ['location_a UUID query parameter is required.']
        if not raw_b:
            missing['location_b'] = ['location_b UUID query parameter is required.']
        if missing:
            raise serializers.ValidationError(missing)

        loc_a_id = validate_uuid_param(raw_a, 'location_a')
        loc_b_id = validate_uuid_param(raw_b, 'location_b')
        include_mock = validate_bool_param(
            request.query_params.get('include_mock'), 'include_mock', default=False
        )

        locs = {
            str(loc.id): loc
            for loc in Location.objects.select_related('parent', 'dataset_source').filter(
                id__in=[loc_a_id, loc_b_id]
            )
        }
        loc_a = locs.get(loc_a_id)
        loc_b = locs.get(loc_b_id)
        if not loc_a or not loc_b:
            return api_error_response(
                'not_found',
                'One or both requested locations were not found.',
                http_status=status.HTTP_404_NOT_FOUND,
            )

        has_real_city = Location.objects.filter(city__iexact=loc_a.city, is_mock=False).exists()
        if not include_mock and has_real_city and (loc_a.is_mock or loc_b.is_mock):
            return api_error_response(
                'not_found',
                'Mock comparison targets require include_mock=true when verified city records exist.',
                http_status=status.HTTP_404_NOT_FOUND,
            )

        profile_a = build_location_profile(loc_a, include_mock=include_mock)
        profile_b = build_location_profile(loc_b, include_mock=include_mock)
        same_granularity = loc_a.location_type == loc_b.location_type

        comparable_metrics = []
        skipped_comparisons = []
        incompatibility_reasons = []
        periods_compatible = True

        if not same_granularity:
            incompatibility_reasons.append(
                f'Differing spatial granularities ({loc_a.location_type} vs {loc_b.location_type}); '
                'numeric deltas are withheld rather than interpolated across spatial scales.'
            )
        else:
            terr_a = profile_a.get('terrain_and_infrastructure') or {}
            terr_b = profile_b.get('terrain_and_infrastructure') or {}
            loc_meta_a = profile_a.get('location') or {}
            loc_meta_b = profile_b.get('location') or {}

            # Static physiographic attributes across identical administrative resolution
            if loc_a.location_type in ('ward', 'zone'):
                for key, label, unit in (
                    ('area_sq_km', 'Administrative Area', 'sq km'),
                    ('elevation_m', 'Mean Elevation', 'm MSL'),
                ):
                    va = terr_a.get(key) if terr_a.get(key) is not None else loc_meta_a.get(key)
                    vb = terr_b.get(key) if terr_b.get(key) is not None else loc_meta_b.get(key)
                    row = _build_metric_delta(key, label, unit, va, vb, 'static', 'static')
                    if row:
                        comparable_metrics.append(row)

            if terr_a and terr_b:
                t_res_ok = terr_a.get('spatial_resolution') == terr_b.get('spatial_resolution')
                t_period_ok, t_period_reason = _periods_comparable(
                    terr_a.get('recorded_at'),
                    terr_a.get('recorded_at'),
                    terr_b.get('recorded_at'),
                    terr_b.get('recorded_at'),
                )
                if not t_res_ok:
                    reason = (
                        f"Terrain records differ in spatial resolution "
                        f"({terr_a.get('spatial_resolution')} vs {terr_b.get('spatial_resolution')})."
                    )
                    incompatibility_reasons.append(reason)
                    skipped_comparisons.append({'domain': 'terrain', 'reason': reason})
                elif not t_period_ok:
                    periods_compatible = False
                    incompatibility_reasons.append(t_period_reason)
                    skipped_comparisons.append({'domain': 'terrain', 'reason': t_period_reason})
                else:
                    for key, label, unit in (
                        ('drain_length_km', 'Surveyed SWD Drain Length', 'km'),
                        ('drainage_density_km_per_sq_km', 'SWD Drainage Density', 'km/sq km'),
                        ('drainage_capacity_index', 'Structural Drainage Indicator', '0–1 index'),
                        ('cflows_high_hazard_sq_km', 'CFLOWS High-Hazard Overlap', 'sq km'),
                        ('cflows_hazard_overlap_pct', 'CFLOWS Overlap Share', '%'),
                        ('historical_hotspot_count', 'Historical Flood Hotspots (2015/2020)', 'count'),
                    ):
                        row = _build_metric_delta(
                            key,
                            label,
                            unit,
                            terr_a.get(key),
                            terr_b.get(key),
                            terr_a.get('recorded_at'),
                            terr_b.get('recorded_at'),
                        )
                        if row:
                            comparable_metrics.append(row)
            elif terr_a or terr_b:
                reason = 'Only one location has SWD terrain/infrastructure records; incomplete pair skipped.'
                incompatibility_reasons.append(reason)
                skipped_comparisons.append({'domain': 'terrain', 'reason': reason})

            gw_a = profile_a.get('groundwater_station') or {}
            gw_b = profile_b.get('groundwater_station') or {}
            if gw_a and gw_b:
                pa = f"{gw_a.get('earliest_recorded_at')}..{gw_a.get('latest_recorded_at')}"
                pb = f"{gw_b.get('earliest_recorded_at')}..{gw_b.get('latest_recorded_at')}"
                gw_period_ok, gw_reason = _periods_comparable(
                    gw_a.get('earliest_recorded_at'),
                    gw_a.get('latest_recorded_at'),
                    gw_b.get('earliest_recorded_at'),
                    gw_b.get('latest_recorded_at'),
                )
                gw_unit_ok = gw_a.get('unit') == gw_b.get('unit')
                if not gw_unit_ok:
                    reason = f"Incompatible groundwater depth units ({gw_a.get('unit')} vs {gw_b.get('unit')})."
                    incompatibility_reasons.append(reason)
                    skipped_comparisons.append({'domain': 'groundwater', 'period_a': pa, 'period_b': pb, 'reason': reason})
                elif not gw_period_ok:
                    periods_compatible = False
                    incompatibility_reasons.append(gw_reason)
                    skipped_comparisons.append({'domain': 'groundwater', 'period_a': pa, 'period_b': pb, 'reason': gw_reason})
                else:
                    ea = _parse_iso_date(gw_a.get('latest_recorded_at'))
                    eb = _parse_iso_date(gw_b.get('latest_recorded_at'))
                    latest_diff_days = abs((ea - eb).days) if (ea and eb) else None
                    for key, label, unit in (
                        ('latest_depth_m', 'Latest Groundwater Depth', 'm bgl'),
                        ('median_depth_m', 'Median Groundwater Depth', 'm bgl'),
                        ('min_depth_m', 'Shallowest Depth Recorded', 'm bgl'),
                        ('max_depth_m', 'Deepest Depth Recorded', 'm bgl'),
                        ('net_observed_change_m', 'Net Observed Depth Change', 'm'),
                    ):
                        if key == 'latest_depth_m' and latest_diff_days is not None and latest_diff_days > 365:
                            skipped_comparisons.append(
                                {
                                    'domain': 'groundwater.latest_depth_m',
                                    'period_a': gw_a.get('latest_recorded_at'),
                                    'period_b': gw_b.get('latest_recorded_at'),
                                    'reason': f'Latest readings are {latest_diff_days} days apart (> 365 days); snapshot delta omitted.',
                                }
                            )
                            continue
                        row = _build_metric_delta(key, label, unit, gw_a.get(key), gw_b.get(key), pa, pb)
                        if row:
                            comparable_metrics.append(row)
            elif gw_a or gw_b:
                reason = 'Only one selected station holds CGWB groundwater measurements; groundwater delta omitted.'
                incompatibility_reasons.append(reason)
                skipped_comparisons.append({'domain': 'groundwater', 'reason': reason})

            wq_a = profile_a.get('water_quality_station') or {}
            wq_b = profile_b.get('water_quality_station') or {}
            if wq_a and wq_b:
                pa = f"{wq_a.get('earliest_sample')}..{wq_a.get('latest_sample')}"
                pb = f"{wq_b.get('earliest_sample')}..{wq_b.get('latest_sample')}"
                med_a = wq_a.get('water_medium')
                med_b = wq_b.get('water_medium')
                wq_period_ok, wq_reason = _periods_comparable(
                    wq_a.get('earliest_sample'),
                    wq_a.get('latest_sample'),
                    wq_b.get('earliest_sample'),
                    wq_b.get('latest_sample'),
                )
                if med_a != med_b:
                    reason = (
                        f'Incompatible water-quality source media ({med_a} vs {med_b}): '
                        'groundwater borewells (TN SW GW) are not directly compared against surface waterways (CPCB).'
                    )
                    incompatibility_reasons.append(reason)
                    skipped_comparisons.append({'domain': 'water_quality', 'period_a': pa, 'period_b': pb, 'reason': reason})
                elif not wq_period_ok:
                    periods_compatible = False
                    incompatibility_reasons.append(wq_reason)
                    skipped_comparisons.append({'domain': 'water_quality', 'period_a': pa, 'period_b': pb, 'reason': wq_reason})
                else:
                    p_a = wq_a.get('parameters') or {}
                    p_b = wq_b.get('parameters') or {}
                    for field, label, unit in (
                        ('ph', 'Median pH', 'pH'),
                        ('tds_mg_l', 'Median TDS', 'mg/L'),
                        ('nitrate_mg_l', 'Median Nitrate', 'mg/L'),
                        ('dissolved_oxygen_mg_l', 'Median Dissolved Oxygen', 'mg/L'),
                    ):
                        va = p_a.get(field, {}).get('median')
                        vb = p_b.get(field, {}).get('median')
                        if va is not None and vb is not None:
                            row = _build_metric_delta(f'{field}_median', label, unit, va, vb, pa, pb)
                            if row:
                                comparable_metrics.append(row)
                        elif va is not None or vb is not None:
                            skipped_comparisons.append(
                                {
                                    'domain': f'water_quality.{field}',
                                    'period_a': pa,
                                    'period_b': pb,
                                    'reason': f'{label} is missing for one station; partial pair omitted rather than zero-filled.',
                                }
                            )
            elif wq_a or wq_b:
                reason = 'Only one selected station holds water-quality laboratory observations; water-quality delta omitted.'
                incompatibility_reasons.append(reason)
                skipped_comparisons.append({'domain': 'water_quality', 'reason': reason})

        is_comparable = bool(same_granularity and comparable_metrics and len(incompatibility_reasons) == 0)
        if not incompatibility_reasons:
            summary_note = 'Direct metric deltas reflect compatible units, identical spatial granularity, and comparable observation periods.'
        else:
            summary_note = incompatibility_reasons[0]

        any_mock = bool(loc_a.is_mock or loc_b.is_mock)
        return Response(
            {
                'comparability': {
                    'same_granularity': same_granularity,
                    'periods_comparable': periods_compatible,
                    'units_verified': True,
                    'is_scientifically_comparable': is_comparable,
                    'granularity_a': loc_a.location_type,
                    'granularity_b': loc_b.location_type,
                    'incompatibility_reasons': incompatibility_reasons,
                    'skipped_comparisons': skipped_comparisons,
                    'note': summary_note,
                },
                'location_a': profile_a,
                'location_b': profile_b,
                'comparable_metrics': comparable_metrics,
                'is_mock': any_mock,
                'data_source': 'mock' if any_mock else 'database',
            }
        )


def _collect_historical_report_rows(city, module, dt_from, dt_to, include_mock=False, per_module_limit=100):
    """Collect real (or mock-filtered) historical observation rows separate from ML predictions."""
    rows = []
    city_has_real = Location.objects.filter(city__iexact=city, is_mock=False).exists()

    def _apply_filters(qs, date_field):
        if not include_mock and (city_has_real or qs.filter(is_mock=False).exists()):
            qs = qs.filter(is_mock=False)
        if dt_from:
            qs = qs.filter(**{f'{date_field}__date__gte': dt_from})
        if dt_to:
            qs = qs.filter(**{f'{date_field}__date__lte': dt_to})
        return qs

    if module in (None, 'all', 'groundwater'):
        gw_qs = _apply_filters(
            GroundwaterData.objects.select_related('location', 'dataset_source').filter(
                location__city__iexact=city
            ),
            'recorded_at',
        )
        for r in gw_qs.order_by('-recorded_at')[:per_module_limit]:
            rows.append(
                {
                    'id': str(r.id),
                    'record_type': 'historical_observation',
                    'city': r.location.city,
                    'module': 'groundwater',
                    'location_id': str(r.location_id),
                    'location_name': r.location.name,
                    'spatial_resolution': r.spatial_resolution,
                    'observation_date': r.recorded_at.date().isoformat(),
                    'metric_summary': f'{float(r.water_table_depth_m):.2f} m bgl',
                    'dataset_source': r.dataset_source.source_organization,
                    'dataset_name': r.dataset_source.name,
                    'dataset_date': r.dataset_source.dataset_date.isoformat(),
                    'licence': r.dataset_source.licence,
                    'is_mock': r.is_mock,
                    'risk_score': None,
                    'confidence_score': None,
                }
            )

    if module in (None, 'all', 'scarcity'):
        sc_qs = _apply_filters(
            EnvironmentalData.objects.select_related('location', 'dataset_source').filter(
                location__city__iexact=city,
                water_supply_mld__isnull=False,
                water_demand_mld__isnull=False,
            ),
            'recorded_at',
        )
        for r in sc_qs.order_by('-recorded_at')[:per_module_limit]:
            rows.append(
                {
                    'id': str(r.id),
                    'record_type': 'historical_observation',
                    'city': r.location.city,
                    'module': 'scarcity',
                    'location_id': str(r.location_id),
                    'location_name': r.location.name,
                    'spatial_resolution': r.spatial_resolution,
                    'observation_date': r.recorded_at.date().isoformat(),
                    'metric_summary': f'{float(r.water_supply_mld):g} vs {float(r.water_demand_mld):g} MLD',
                    'dataset_source': r.dataset_source.source_organization,
                    'dataset_name': r.dataset_source.name,
                    'dataset_date': r.dataset_source.dataset_date.isoformat(),
                    'licence': r.dataset_source.licence,
                    'is_mock': r.is_mock,
                    'risk_score': None,
                    'confidence_score': None,
                }
            )

    if module in (None, 'all', 'flooding'):
        fl_qs = _apply_filters(
            EnvironmentalData.objects.select_related('location', 'dataset_source').filter(
                location__city__iexact=city,
                drainage_capacity_index__isnull=False,
            ),
            'recorded_at',
        )
        for r in fl_qs.order_by('-recorded_at')[:per_module_limit]:
            elev = f'{float(r.location.elevation_m):.1f}m' if r.location.elevation_m is not None else 'N/A'
            rows.append(
                {
                    'id': str(r.id),
                    'record_type': 'historical_observation',
                    'city': r.location.city,
                    'module': 'flooding',
                    'location_id': str(r.location_id),
                    'location_name': r.location.name,
                    'spatial_resolution': r.spatial_resolution,
                    'observation_date': r.recorded_at.date().isoformat(),
                    'metric_summary': f'Elev {elev} · Drain idx {float(r.drainage_capacity_index):.2f}',
                    'dataset_source': r.dataset_source.source_organization,
                    'dataset_name': r.dataset_source.name,
                    'dataset_date': r.dataset_source.dataset_date.isoformat(),
                    'licence': r.dataset_source.licence,
                    'is_mock': r.is_mock,
                    'risk_score': None,
                    'confidence_score': None,
                }
            )

    if module in (None, 'all', 'contamination'):
        wq_qs = _apply_filters(
            WaterQualityData.objects.select_related('location', 'dataset_source').filter(
                location__city__iexact=city
            ),
            'sampled_at',
        )
        for r in wq_qs.order_by('-sampled_at')[:per_module_limit]:
            parts = []
            if r.ph is not None:
                parts.append(f'pH {float(r.ph):.1f}')
            if r.tds_mg_l is not None:
                parts.append(f'TDS {float(r.tds_mg_l):.0f} mg/L')
            if r.nitrate_mg_l is not None:
                parts.append(f'NO3 {float(r.nitrate_mg_l):.1f} mg/L')
            rows.append(
                {
                    'id': str(r.id),
                    'record_type': 'historical_observation',
                    'city': r.location.city,
                    'module': 'contamination',
                    'location_id': str(r.location_id),
                    'location_name': r.location.name,
                    'spatial_resolution': r.spatial_resolution,
                    'observation_date': r.sampled_at.date().isoformat(),
                    'metric_summary': ' · '.join(parts) if parts else 'Sample recorded',
                    'dataset_source': r.dataset_source.source_organization,
                    'dataset_name': r.dataset_source.name,
                    'dataset_date': r.dataset_source.dataset_date.isoformat(),
                    'licence': r.dataset_source.licence,
                    'is_mock': r.is_mock,
                    'risk_score': None,
                    'confidence_score': None,
                }
            )

    rows.sort(key=lambda item: item['observation_date'], reverse=True)
    return rows


class AnalyticsTrendsView(APIView):
    """Historical observations & separate prediction ledger for Recharts & ReportsPage."""

    def get(self, request):
        city = request.query_params.get('city', settings.JALNETRA_CONFIG['DEFAULT_STUDY_CITY'])
        module = validate_enum_param(
            request.query_params.get('module'), ALLOWED_MODULES, 'module', allow_all=True
        )
        report_type = (
            validate_enum_param(
                request.query_params.get('report_type'),
                ALLOWED_REPORT_TYPES,
                'report_type',
            )
            or 'all'
        )
        include_mock = validate_bool_param(
            request.query_params.get('include_mock'), 'include_mock', default=False
        )
        dt_from, dt_to = validate_date_range(
            request.query_params.get('from'),
            request.query_params.get('to'),
        )

        hist_rows = []
        if report_type in ('historical', 'all'):
            hist_rows = _collect_historical_report_rows(
                city, module, dt_from, dt_to, include_mock=include_mock, per_module_limit=60
            )

        has_real = Location.objects.filter(city__iexact=city, is_mock=False).exists()
        pred_rows = []
        if report_type in ('predictions', 'all'):
            preds_qs = Prediction.objects.select_related('location', 'model_version').filter(
                location__city__iexact=city
            )
            if not include_mock and (has_real or preds_qs.filter(is_mock=False).exists()):
                preds_qs = preds_qs.filter(is_mock=False)
            if module and module != 'all':
                preds_qs = preds_qs.filter(module=module)
            if dt_from:
                preds_qs = preds_qs.filter(created_at__date__gte=dt_from)
            if dt_to:
                preds_qs = preds_qs.filter(created_at__date__lte=dt_to)
            for p in preds_qs[:50]:
                item = PredictionSerializer(p).data
                item['historical_baseline'] = _baseline_for_prediction(p)
                item['record_type'] = 'ml_prediction'
                pred_rows.append(item)

        datasets_qs = DatasetSource.objects.all()
        if not include_mock and datasets_qs.filter(is_mock=False).exists():
            datasets_qs = datasets_qs.filter(is_mock=False)
        source = datasets_qs.first()
        any_mock = any(r['is_mock'] for r in (hist_rows + pred_rows))
        return Response(
            {
                'study_city': city,
                'report_type': report_type,
                'generated_at': timezone.now().isoformat(),
                'is_mock': any_mock,
                'data_source': 'mock' if any_mock else 'database',
                'provenance': {
                    'source': source.source_organization if source else 'JALNETRA PostGIS',
                    'date': str(source.dataset_date) if source else '',
                    'licence': source.licence if source else '',
                    'spatial_resolution': source.spatial_resolution if source else 'multi-scale',
                },
                'dataset_count': datasets_qs.count(),
                'historical_observations': hist_rows,
                'historical_vs_predicted': pred_rows,
            }
        )


class ReportsExportView(APIView):
    """Export provenance-tagged historical observations & separate predictions in CSV or JSON."""

    def get(self, request):
        fmt = (
            validate_enum_param(
                request.query_params.get('format'),
                {'json', 'csv'},
                field_name='format',
            )
            or 'json'
        )
        report_type = (
            validate_enum_param(
                request.query_params.get('report_type'),
                ALLOWED_REPORT_TYPES,
                'report_type',
            )
            or 'all'
        )
        city = request.query_params.get('city', settings.JALNETRA_CONFIG['DEFAULT_STUDY_CITY'])
        module = validate_enum_param(
            request.query_params.get('module'), ALLOWED_MODULES, 'module', allow_all=True
        )
        include_mock = validate_bool_param(
            request.query_params.get('include_mock'), 'include_mock', default=False
        )
        dt_from, dt_to = validate_date_range(
            request.query_params.get('from'),
            request.query_params.get('to'),
        )

        hist_rows = []
        if report_type in ('historical', 'all'):
            hist_rows = _collect_historical_report_rows(
                city, module, dt_from, dt_to, include_mock=include_mock, per_module_limit=200
            )

        has_real = Location.objects.filter(city__iexact=city, is_mock=False).exists()
        pred_rows = []
        if report_type in ('predictions', 'all'):
            preds_qs = Prediction.objects.select_related('location', 'model_version').filter(
                location__city__iexact=city
            )
            if not include_mock and (has_real or preds_qs.filter(is_mock=False).exists()):
                preds_qs = preds_qs.filter(is_mock=False)
            if module and module != 'all':
                preds_qs = preds_qs.filter(module=module)
            if dt_from:
                preds_qs = preds_qs.filter(created_at__date__gte=dt_from)
            if dt_to:
                preds_qs = preds_qs.filter(created_at__date__lte=dt_to)
            for p in preds_qs[:200]:
                item = PredictionSerializer(p).data
                item['historical_baseline'] = _baseline_for_prediction(p)
                item['record_type'] = 'ml_prediction'
                pred_rows.append(item)

        datasets_qs = DatasetSource.objects.all()
        if not include_mock and datasets_qs.filter(is_mock=False).exists():
            datasets_qs = datasets_qs.filter(is_mock=False)
        source = datasets_qs.first()
        provenance = {
            'source': source.source_organization if source else 'JALNETRA PostGIS',
            'date': str(source.dataset_date) if source else '',
            'licence': source.licence if source else '',
            'spatial_resolution': source.spatial_resolution if source else 'multi-scale',
        }

        if fmt == 'csv':
            buffer = io.StringIO()
            writer = csv.writer(buffer)
            writer.writerow(
                [
                    'Record Type',
                    'ID',
                    'City',
                    'Module',
                    'Location',
                    'Spatial Resolution',
                    'Observation Date',
                    'Metric / Baseline Summary',
                    'Predicted Value',
                    'Unit',
                    'Risk Score',
                    'Risk Level',
                    'Confidence Score',
                    'Model Version',
                    'Is Mock',
                    'Provenance Source',
                    'Source Date',
                    'Licence',
                ]
            )
            for r in hist_rows:
                writer.writerow(
                    [
                        'historical_observation',
                        r['id'],
                        r['city'],
                        r['module'],
                        r['location_name'],
                        r['spatial_resolution'],
                        r['observation_date'],
                        r['metric_summary'],
                        '',
                        '',
                        '',
                        '',
                        '',
                        '',
                        r['is_mock'],
                        r['dataset_source'],
                        r['dataset_date'],
                        r['licence'],
                    ]
                )
            for r in pred_rows:
                writer.writerow(
                    [
                        'ml_prediction',
                        r['id'],
                        r['city'],
                        r['module'],
                        r['location_name'],
                        r['analysis_resolution'],
                        r['created_at'],
                        r['historical_baseline'],
                        r['predicted_value'],
                        r['unit'],
                        r['risk_score'],
                        r['risk_level'],
                        'null' if r['confidence_score'] is None else r['confidence_score'],
                        r['model_version'],
                        r['is_mock'],
                        provenance['source'],
                        provenance['date'],
                        provenance['licence'],
                    ]
                )
            response = HttpResponse(buffer.getvalue(), content_type='text/csv; charset=utf-8')
            response['Content-Disposition'] = (
                f'attachment; filename="jalnetra-{city.lower()}-{report_type}-report.csv"'
            )
            return response

        return Response(
            {
                'study_city': city,
                'report_type': report_type,
                'exported_at': timezone.now().isoformat(),
                'is_mock': any(r['is_mock'] for r in (hist_rows + pred_rows)),
                'provenance': provenance,
                'historical_observations': hist_rows,
                'predictions': pred_rows,
                'records': (
                    hist_rows
                    if report_type == 'historical'
                    else pred_rows
                    if report_type == 'predictions'
                    else hist_rows + pred_rows
                ),
            }
        )
