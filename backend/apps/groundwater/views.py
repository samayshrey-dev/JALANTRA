from collections import OrderedDict, defaultdict
from datetime import timedelta
import math
import statistics
from django.conf import settings
from django.db.models import Max
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.analytics.models import EnvironmentalData
from apps.locations.models import Location
from apps.ml_engine.interfaces import execute_and_persist_prediction
from apps.ml_engine.serializers import PredictionSerializer
from jalnetra_backend.exceptions import api_error_response
from jalnetra_backend.permissions import AnalystOrDemoWritePermission
from jalnetra_backend.validators import (
    ALLOWED_GW_RANGES,
    validate_bool_param,
    validate_date_range,
    validate_enum_param,
    validate_uuid_list_param,
    validate_uuid_param,
)
from .aliases import build_alias_analysis, strip_cgwb_station_suffix
from .models import GroundwaterData
from .serializers import GroundwaterPredictRequestSerializer


def _pearson_r(pairs):
    """Compute Pearson correlation r only when >= 6 non-null paired points exist cleanly."""
    if len(pairs) < 6:
        return None
    xs = [p[0] for p in pairs]
    ys = [p[1] for p in pairs]
    mean_x = sum(xs) / len(xs)
    mean_y = sum(ys) / len(ys)
    num = sum((x - mean_x) * (y - mean_y) for x, y in pairs)
    den_x = math.sqrt(sum((x - mean_x) ** 2 for x in xs))
    den_y = math.sqrt(sum((y - mean_y) ** 2 for y in ys))
    if den_x == 0 or den_y == 0:
        return None
    return round(num / (den_x * den_y), 3)


class GroundwaterMeasurementsView(APIView):
    """Retrieve historical groundwater analytics (1Y/5Y/10Y/All), multi-station compare & rainfall pairing."""

    def get(self, request):
        location_id = validate_uuid_param(request.query_params.get('location_id'), 'location_id')
        location_ids = validate_uuid_list_param(
            request.query_params.get('location_ids'), 'location_ids', max_items=10
        )
        range_param = (
            validate_enum_param(
                request.query_params.get('range'), ALLOWED_GW_RANGES, 'range'
            )
            or 'all'
        )
        dt_from, dt_to = validate_date_range(
            request.query_params.get('from'),
            request.query_params.get('to'),
        )
        city = request.query_params.get('city', settings.JALNETRA_CONFIG['DEFAULT_STUDY_CITY'])
        include_mock = validate_bool_param(
            request.query_params.get('include_mock'), 'include_mock', default=False
        )

        base_qs = GroundwaterData.objects.select_related('location', 'dataset_source').filter(
            location__city__iexact=city
        )
        if not include_mock and base_qs.filter(is_mock=False).exists():
            base_qs = base_qs.filter(is_mock=False)

        # Anchor relative ranges (1y/5y/10y) cleanly to latest observed measurement in dataset
        if not dt_from and range_param != 'all':
            latest_dt = base_qs.aggregate(latest=Max('recorded_at'))['latest']
            if latest_dt:
                days_map = {'1y': 365, '5y': 1826, '10y': 3652}
                dt_from = (latest_dt - timedelta(days=days_map[range_param])).date()

        ranged_base = base_qs
        if dt_from:
            ranged_base = ranged_base.filter(recorded_at__date__gte=dt_from)
        if dt_to:
            ranged_base = ranged_base.filter(recorded_at__date__lte=dt_to)

        qs = ranged_base
        target_loc_id = location_id
        if location_id:
            loc_qs = qs.filter(location_id=location_id)
            if loc_qs.exists():
                qs = loc_qs
            else:
                latest_station = ranged_base.order_by('-recorded_at').first() or base_qs.order_by('-recorded_at').first()
                if latest_station:
                    qs = ranged_base.filter(location_id=latest_station.location_id)
                    target_loc_id = str(latest_station.location_id)

        records = list(qs.order_by('recorded_at'))

        # Build defensible monthly rainfall lookup (station match OR TN Chennai rain telemetry monthly mean, 2021-2025)
        station_env_map = {}
        city_monthly_rain = defaultdict(list)
        env_qs = EnvironmentalData.objects.filter(
            location__city__iexact=city,
            rainfall_mm__isnull=False,
        )
        if not include_mock and env_qs.filter(is_mock=False).exists():
            env_qs = env_qs.filter(is_mock=False)
        for env in env_qs.filter(spatial_resolution='station').values_list('location_id', 'recorded_at', 'rainfall_mm'):
            ym = env[1].strftime('%Y-%m')
            val = float(env[2])
            station_env_map[(str(env[0]), ym)] = val
            city_monthly_rain[ym].append(val)

        # Sum daily telemetry gauges per month across active stations where available
        city_monthly_avg = {}
        if city_monthly_rain:
            per_st_ym = defaultdict(float)
            for loc_uid, rec_dt, rain_val in env_qs.filter(spatial_resolution='station').values_list(
                'location_id', 'recorded_at', 'rainfall_mm'
            ):
                per_st_ym[(str(loc_uid), rec_dt.strftime('%Y-%m'))] += float(rain_val)
            grouped_ym = defaultdict(list)
            for (_, ym), total_mm in per_st_ym.items():
                grouped_ym[ym].append(total_mm)
            for ym, vals in grouped_ym.items():
                city_monthly_avg[ym] = round(sum(vals) / len(vals), 2)

        recent_records = records if range_param != 'all' or len(records) <= 60 else records[-60:]
        trend = []
        corr_pairs = []
        for rec in recent_records:
            depth = float(rec.water_table_depth_m)
            ym = rec.recorded_at.strftime('%Y-%m')
            matched_rain = station_env_map.get((str(rec.location_id), ym))
            if matched_rain is None and not rec.is_mock:
                matched_rain = city_monthly_avg.get(ym)
            if matched_rain is not None:
                corr_pairs.append((depth, matched_rain))
            label = rec.recorded_at.strftime('%b %y') if not rec.is_mock else rec.recorded_at.strftime('%b')
            trend.append(
                {
                    'month': label,
                    'recorded_at': rec.recorded_at.date().isoformat(),
                    'depth_m_bgl': round(depth, 2),
                    'pre_monsoon': round(depth, 2) if rec.recorded_at.month in (1, 2, 3, 4, 5, 6) else None,
                    'post_monsoon': round(depth, 2) if rec.recorded_at.month in (7, 8, 9, 10, 11, 12) else None,
                    'rainfall_mm': round(matched_rain, 2) if matched_rain is not None else None,
                }
            )

        latest_depth = trend[-1]['depth_m_bgl'] if trend else 0.0
        net_change_window = round(trend[-1]['depth_m_bgl'] - trend[0]['depth_m_bgl'], 2) if len(trend) >= 2 else 0.0

        # Compute descriptive statistics per station plus evidence-gated alias rollups
        all_ranged_objs = list(ranged_base.select_related('location').order_by('location_id', 'recorded_at'))
        st_rows = defaultdict(list)
        st_meta = {}
        for rec in all_ranged_objs:
            lid = str(rec.location_id)
            st_rows[lid].append((rec.recorded_at, float(rec.water_table_depth_m)))
            st_meta[lid] = (rec.location.name, rec.location.code, rec.spatial_resolution)

        alias_groups, unverified_name_pairs, station_alias_meta = build_alias_analysis(all_ranged_objs)

        comparisons = []
        for lid, series_pts in st_rows.items():
            loc_name, loc_code, loc_res = st_meta[lid]
            meta = station_alias_meta.get(lid, {})
            vals = [p[1] for p in series_pts]
            pre_vals = [p[1] for p in series_pts if p[0].month in (1, 2, 3, 4, 5)]
            post_vals = [p[1] for p in series_pts if p[0].month in (10, 11, 12)]
            pre_m = round(sum(pre_vals) / len(pre_vals), 2) if pre_vals else None
            post_m = round(sum(post_vals) / len(post_vals), 2) if post_vals else None
            comparisons.append(
                {
                    'location_id': lid,
                    'code': loc_code,
                    'location_name': loc_name,
                    'alias_group_id': meta.get('alias_group_id'),
                    'canonical_station_name': meta.get('canonical_station_name', strip_cgwb_station_suffix(loc_name)),
                    'is_aliased_group': bool(meta.get('is_aliased_group', False)),
                    'evidence_status': meta.get('evidence_status', 'distinct_station'),
                    'grouped_raw_names': meta.get('grouped_raw_names', [strip_cgwb_station_suffix(loc_name)]),
                    'resolution': loc_res,
                    'latest_depth_m': round(vals[-1], 2),
                    'min_depth_m': round(min(vals), 2),
                    'max_depth_m': round(max(vals), 2),
                    'median_depth_m': round(statistics.median(vals), 2),
                    'mean_depth_m': round(sum(vals) / len(vals), 2),
                    'net_observed_change_m': round(vals[-1] - vals[0], 2) if len(vals) >= 2 else 0.0,
                    'record_count': len(vals),
                    'pre_monsoon_m': pre_m,
                    'post_monsoon_m': post_m,
                    'seasonal_delta_m': round(post_m - pre_m, 2) if (pre_m is not None and post_m is not None) else None,
                    'recorded_at': series_pts[-1][0].date().isoformat(),
                    'risk_score': None,
                    'risk_level': None,
                    'observation_only': True,
                }
            )
        comparisons.sort(key=lambda item: item['latest_depth_m'], reverse=True)

        # Optional multi-station comparison series (?location_ids=uuid1,uuid2,...)
        compare_ids = location_ids or ([target_loc_id] if target_loc_id else [])
        station_series = []
        for lid in compare_ids:
            if lid in st_rows:
                loc_name, loc_code, _ = st_meta[lid]
                pts = st_rows[lid]
                station_series.append(
                    {
                        'location_id': lid,
                        'code': loc_code,
                        'location_name': loc_name,
                        'series': [
                            {'recorded_at': dt.date().isoformat(), 'depth_m_bgl': round(val, 2)}
                            for dt, val in pts[-60:]
                        ],
                    }
                )

        any_mock = any(r.is_mock for r in records)
        source_obj = records[0].dataset_source if records else None
        depths_all = [float(r.water_table_depth_m) for r in records]
        return Response(
            {
                'location_id': target_loc_id or (str(records[0].location_id) if records else None),
                'spatial_resolution': records[0].spatial_resolution if records else 'station',
                'unit': 'm_bgl',
                'range_applied': range_param,
                'is_extrapolated': False,
                'latest_depth_m': latest_depth,
                'seasonal_change_m': net_change_window,
                'descriptive_stats': {
                    'station_count': len(comparisons),
                    'observation_count': len(records),
                    'min_depth_m': round(min(depths_all), 2) if depths_all else None,
                    'max_depth_m': round(max(depths_all), 2) if depths_all else None,
                    'median_depth_m': round(statistics.median(depths_all), 2) if depths_all else None,
                    'mean_depth_m': round(sum(depths_all) / len(depths_all), 2) if depths_all else None,
                    'net_observed_change_m': net_change_window,
                    'observation_start_date': records[0].recorded_at.date().isoformat() if records else None,
                    'observation_end_date': records[-1].recorded_at.date().isoformat() if records else None,
                },
                'rainfall_correlation': {
                    'pearson_r': _pearson_r(corr_pairs),
                    'paired_months': len(corr_pairs),
                    'temporal_overlap_only': True,
                    'rainfall_source': 'TN SW GW Telemetry Chennai Rain Gauges (2021-2025)',
                    'note': 'Computed only across co-occurring non-null monthly rainfall observations (min 6 paired months). Historical pre-2021 months leave rainfall null without extrapolation.',
                },
                'trend': trend,
                'station_series': station_series,
                'comparisons': comparisons,
                'alias_groups': alias_groups,
                'unverified_name_pairs': unverified_name_pairs,
                'alias_policy': (
                    'Original CGWB station IDs, names, and observations remain unaltered. Stations are grouped '
                    'only when spatial proximity (<= 250 m) and non-conflicting overlapping depths verify a '
                    'single borehole; divergent or spatially distinct wells stay strictly separate.'
                ),
                'is_mock': any_mock,
                'data_source': 'mock' if any_mock else (source_obj.source_organization if source_obj else 'database'),
                'provenance': {
                    'source': source_obj.source_organization if source_obj else 'Database',
                    'date': str(source_obj.dataset_date) if source_obj else '',
                    'licence': source_obj.licence if source_obj else '',
                },
            }
        )


class GroundwaterPredictView(APIView):
    """Location-first groundwater forecast endpoint using ml_engine contracts."""

    permission_classes = [AnalystOrDemoWritePermission]

    def post(self, request):
        serializer = GroundwaterPredictRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        validated = serializer.validated_data

        location_id = validated['location_id']
        try:
            location = Location.objects.get(pk=location_id)
        except Location.DoesNotExist:
            return api_error_response(
                'not_found',
                'Target location not found.',
                http_status=status.HTTP_404_NOT_FOUND,
            )

        latest_gw = GroundwaterData.objects.filter(location=location).order_by('-recorded_at').first()
        latest_env = EnvironmentalData.objects.filter(location=location).order_by('-recorded_at').first()
        overrides = validated.get('overrides', {})

        current_depth = overrides.get(
            'current_depth_m',
            float(latest_gw.water_table_depth_m) if latest_gw else None,
        )
        rainfall = overrides.get(
            'rainfall_mm',
            float(latest_env.rainfall_mm) if (latest_env and latest_env.rainfall_mm is not None) else None,
        )
        extraction = overrides.get(
            'extraction_rate_mld',
            float(latest_gw.extraction_rate_mld) if (latest_gw and latest_gw.extraction_rate_mld is not None) else None,
        )
        recharge = overrides.get(
            'recharge_estimate_mm',
            float(latest_gw.recharge_estimate_mm) if (latest_gw and latest_gw.recharge_estimate_mm is not None) else None,
        )

        missing = {}
        if current_depth is None:
            missing['current_depth_m'] = ['No historical groundwater depth stored and no override provided.']
        if rainfall is None:
            missing['rainfall_mm'] = ['No historical rainfall stored and no override provided.']
        if extraction is None:
            missing['extraction_rate_mld'] = ['No historical extraction rate stored and no override provided.']
        if missing:
            return api_error_response(
                'missing_domain_features',
                'Required groundwater features are missing for this location.',
                missing,
                http_status=status.HTTP_422_UNPROCESSABLE_ENTITY,
            )

        resolution = latest_gw.spatial_resolution if latest_gw else (
            'station' if location.location_type == 'station' else location.location_type
        )
        input_data = {
            'location_id': str(location.id),
            'city': location.city,
            'analysis_resolution': resolution,
            'current_depth_m': float(current_depth),
            'rainfall_mm': float(rainfall),
            'extraction_rate_mld': float(extraction),
            'recharge_estimate_mm': float(recharge) if recharge is not None else None,
            'horizon_days': validated['horizon_days'],
        }
        provenance = {
            'groundwater_record_id': str(latest_gw.id) if latest_gw else None,
            'environmental_record_id': str(latest_env.id) if latest_env else None,
            'dataset_source': latest_gw.dataset_source.name if latest_gw else 'scenario_override',
            'overrides_applied': sorted(overrides.keys()),
        }

        try:
            pred, _ = execute_and_persist_prediction(
                module='groundwater',
                location=location,
                input_data=input_data,
                input_provenance=provenance,
                requested_by=request.user,
                horizon_days=validated['horizon_days'],
            )
        except RuntimeError as exc:
            return api_error_response(
                'model_unavailable',
                str(exc),
                http_status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        return Response(PredictionSerializer(pred).data, status=status.HTTP_201_CREATED)
