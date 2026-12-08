from collections import OrderedDict
from datetime import datetime
from django.conf import settings
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.analytics.models import EnvironmentalData
from apps.locations.models import Location
from apps.ml_engine.interfaces import execute_and_persist_prediction
from apps.ml_engine.serializers import PredictionSerializer
from jalnetra_backend.exceptions import api_error_response
from jalnetra_backend.permissions import AnalystOrDemoWritePermission
from jalnetra_backend.risk_bands import classify_risk_score
from .models import GroundwaterData
from .serializers import GroundwaterPredictRequestSerializer


class GroundwaterMeasurementsView(APIView):
    """Retrieve historical groundwater observations (m bgl) keeping real & mock records strictly isolated."""

    def get(self, request):
        location_id = request.query_params.get('location_id')
        date_from = request.query_params.get('from')
        date_to = request.query_params.get('to')
        city = request.query_params.get('city', settings.JALNETRA_CONFIG['DEFAULT_STUDY_CITY'])
        include_mock = request.query_params.get('include_mock', '').lower() == 'true'

        if date_from and date_to:
            try:
                dt_from = datetime.fromisoformat(date_from)
                dt_to = datetime.fromisoformat(date_to)
                if dt_from > dt_to:
                    raise ValueError('from date must be <= to date.')
            except ValueError as exc:
                return api_error_response(
                    'validation_error',
                    'Invalid date range.',
                    {'date_range': [str(exc)]},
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
                # If user selected a zone/city or non-station location, show latest station rather than mixing mock
                latest_station = base_qs.order_by('-recorded_at').first()
                if latest_station:
                    qs = base_qs.filter(location_id=latest_station.location_id)
                    target_loc_id = str(latest_station.location_id)

        if date_from:
            qs = qs.filter(recorded_at__date__gte=date_from)
        if date_to:
            qs = qs.filter(recorded_at__date__lte=date_to)

        records = list(qs.order_by('recorded_at'))
        # Keep most recent 24 readings cleanly formatted for chart visualization without interpolation
        recent_records = records[-24:]
        env_map = {}
        env_qs = EnvironmentalData.objects.filter(location__city__iexact=city, rainfall_mm__isnull=False)
        if not include_mock and env_qs.filter(is_mock=False).exists():
            env_qs = env_qs.filter(is_mock=False)
        for env in env_qs:
            env_map[(str(env.location_id), env.recorded_at.strftime('%Y-%m'))] = float(env.rainfall_mm)

        trend = []
        for rec in recent_records:
            depth = float(rec.water_table_depth_m)
            ym = rec.recorded_at.strftime('%Y-%m')
            label = rec.recorded_at.strftime('%b %y') if rec.is_mock is False else rec.recorded_at.strftime('%b')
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

        comparisons = []
        seen_locs = set()
        for rec in base_qs.order_by('-recorded_at'):
            if rec.location_id in seen_locs:
                continue
            seen_locs.add(rec.location_id)
            d = float(rec.water_table_depth_m)
            score = round(min(1.0, max(0.05, d / 18.0)), 2)
            # Compute genuine pre-monsoon (Jan-May) vs post-monsoon (Oct-Dec) averages for this station if recorded
            st_recs = list(base_qs.filter(location_id=rec.location_id).order_by('-recorded_at')[:12])
            pre_vals = [float(r.water_table_depth_m) for r in st_recs if r.recorded_at.month in (1, 2, 3, 4, 5)]
            post_vals = [float(r.water_table_depth_m) for r in st_recs if r.recorded_at.month in (10, 11, 12)]
            comparisons.append(
                {
                    'location_id': str(rec.location_id),
                    'location_name': rec.location.name,
                    'resolution': rec.spatial_resolution,
                    'latest_depth_m': round(d, 2),
                    'pre_monsoon_m': round(sum(pre_vals) / len(pre_vals), 2) if pre_vals else None,
                    'post_monsoon_m': round(sum(post_vals) / len(post_vals), 2) if post_vals else None,
                    'recorded_at': rec.recorded_at.date().isoformat(),
                    'risk_score': score,
                    'risk_level': classify_risk_score(score),
                }
            )

        any_mock = any(r.is_mock for r in records)
        source_obj = records[0].dataset_source if records else None
        return Response(
            {
                'location_id': target_loc_id or (str(records[0].location_id) if records else None),
                'spatial_resolution': records[0].spatial_resolution if records else 'station',
                'unit': 'm_bgl',
                'latest_depth_m': latest_depth,
                'seasonal_change_m': delta,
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
