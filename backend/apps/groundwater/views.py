from collections import OrderedDict
from django.conf import settings
from django.db.models import Avg, Count, Max, Min, Q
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
    validate_bool_param,
    validate_date_range,
    validate_uuid_param,
)
from .models import GroundwaterData
from .serializers import GroundwaterPredictRequestSerializer


class GroundwaterMeasurementsView(APIView):
    """Retrieve historical groundwater observations (m bgl) keeping real & mock records strictly isolated."""

    def get(self, request):
        location_id = validate_uuid_param(request.query_params.get('location_id'), 'location_id')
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

        qs = base_qs
        target_loc_id = location_id
        if location_id:
            loc_qs = qs.filter(location_id=location_id)
            if loc_qs.exists():
                qs = loc_qs
            else:
                latest_station = base_qs.order_by('-recorded_at').first()
                if latest_station:
                    qs = base_qs.filter(location_id=latest_station.location_id)
                    target_loc_id = str(latest_station.location_id)

        if dt_from:
            qs = qs.filter(recorded_at__date__gte=dt_from)
        if dt_to:
            qs = qs.filter(recorded_at__date__lte=dt_to)

        records = list(qs.order_by('recorded_at'))
        recent_records = records[-24:]
        env_map = {}
        env_qs = EnvironmentalData.objects.filter(
            location__city__iexact=city,
            rainfall_mm__isnull=False,
        )
        if not include_mock and env_qs.filter(is_mock=False).exists():
            env_qs = env_qs.filter(is_mock=False)
        for env in env_qs.order_by('-recorded_at')[:500]:
            env_map[(str(env.location_id), env.recorded_at.strftime('%Y-%m'))] = float(env.rainfall_mm)

        trend = []
        for rec in recent_records:
            depth = float(rec.water_table_depth_m)
            ym = rec.recorded_at.strftime('%Y-%m')
            label = rec.recorded_at.strftime('%b %y') if not rec.is_mock else rec.recorded_at.strftime('%b')
            trend.append(
                {
                    'month': label,
                    'recorded_at': rec.recorded_at.date().isoformat(),
                    'depth_m_bgl': round(depth, 2),
                    'pre_monsoon': round(depth, 2) if rec.recorded_at.month in (1, 2, 3, 4, 5, 6) else None,
                    'post_monsoon': round(depth, 2) if rec.recorded_at.month in (7, 8, 9, 10, 11, 12) else None,
                    'rainfall_mm': env_map.get((str(rec.location_id), ym)),
                }
            )

        latest_depth = trend[-1]['depth_m_bgl'] if trend else 0.0
        delta = round(trend[-1]['depth_m_bgl'] - trend[0]['depth_m_bgl'], 2) if len(trend) >= 2 else 0.0

        # Compute per-station descriptive statistics in 2 aggregated queries (zero N+1 loops)
        latest_by_loc = {
            str(r.location_id): r
            for r in base_qs.order_by('location_id', '-recorded_at').distinct('location_id')
        }
        station_stats = base_qs.values('location_id').annotate(
            record_count=Count('id'),
            min_depth_m=Min('water_table_depth_m'),
            max_depth_m=Max('water_table_depth_m'),
            mean_depth_m=Avg('water_table_depth_m'),
            pre_monsoon_m=Avg('water_table_depth_m', filter=Q(recorded_at__month__in=[1, 2, 3, 4, 5])),
            post_monsoon_m=Avg('water_table_depth_m', filter=Q(recorded_at__month__in=[10, 11, 12])),
        )

        comparisons = []
        for row in station_stats:
            loc_key = str(row['location_id'])
            latest_rec = latest_by_loc.get(loc_key)
            if not latest_rec:
                continue
            pre_m = round(float(row['pre_monsoon_m']), 2) if row['pre_monsoon_m'] is not None else None
            post_m = round(float(row['post_monsoon_m']), 2) if row['post_monsoon_m'] is not None else None
            seasonal_delta = round(post_m - pre_m, 2) if (pre_m is not None and post_m is not None) else None
            comparisons.append(
                {
                    'location_id': loc_key,
                    'location_name': latest_rec.location.name,
                    'resolution': latest_rec.spatial_resolution,
                    'latest_depth_m': round(float(latest_rec.water_table_depth_m), 2),
                    'min_depth_m': round(float(row['min_depth_m']), 2),
                    'max_depth_m': round(float(row['max_depth_m']), 2),
                    'mean_depth_m': round(float(row['mean_depth_m']), 2),
                    'record_count': row['record_count'],
                    'pre_monsoon_m': pre_m,
                    'post_monsoon_m': post_m,
                    'seasonal_delta_m': seasonal_delta,
                    'recorded_at': latest_rec.recorded_at.date().isoformat(),
                    'risk_score': None,
                    'risk_level': None,
                    'observation_only': True,
                }
            )
        comparisons.sort(key=lambda item: item['latest_depth_m'], reverse=True)

        any_mock = any(r.is_mock for r in records)
        source_obj = records[0].dataset_source if records else None
        depths_all = [float(r.water_table_depth_m) for r in records]
        return Response(
            {
                'location_id': target_loc_id or (str(records[0].location_id) if records else None),
                'spatial_resolution': records[0].spatial_resolution if records else 'station',
                'unit': 'm_bgl',
                'latest_depth_m': latest_depth,
                'seasonal_change_m': delta,
                'descriptive_stats': {
                    'station_count': len(comparisons),
                    'observation_count': len(records),
                    'min_depth_m': round(min(depths_all), 2) if depths_all else None,
                    'max_depth_m': round(max(depths_all), 2) if depths_all else None,
                    'mean_depth_m': round(sum(depths_all) / len(depths_all), 2) if depths_all else None,
                },
                'trend': trend,
                'comparisons': comparisons,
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
