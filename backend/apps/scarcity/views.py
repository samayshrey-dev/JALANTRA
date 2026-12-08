import json
from collections import OrderedDict
from pathlib import Path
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
from jalnetra_backend.validators import validate_bool_param, validate_uuid_param
from .serializers import ScarcityPredictRequestSerializer


class ScarcityAssessmentsView(APIView):
    """City/six-reservoir macro water supply-vs-demand balance (MLD) — zero fabricated ward demand."""

    def get(self, request):
        location_id = validate_uuid_param(request.query_params.get('location_id'), 'location_id')
        city = request.query_params.get('city', settings.JALNETRA_CONFIG['DEFAULT_STUDY_CITY'])
        include_mock = validate_bool_param(
            request.query_params.get('include_mock'), 'include_mock', default=False
        )

        base_qs = EnvironmentalData.objects.select_related('location', 'dataset_source').filter(
            location__city__iexact=city,
            water_supply_mld__isnull=False,
            water_demand_mld__isnull=False,
        )
        if not include_mock and base_qs.filter(is_mock=False).exists():
            base_qs = base_qs.filter(is_mock=False)

        loc_qs = base_qs.filter(location_id=location_id) if location_id else base_qs
        if not loc_qs.exists():
            loc_qs = base_qs

        month_buckets = OrderedDict()
        records = list(loc_qs.order_by('recorded_at'))
        for rec in records:
            label = rec.recorded_at.strftime('%d %b %y') if not rec.is_mock else rec.recorded_at.strftime('%b')
            supply = float(rec.water_supply_mld)
            demand = float(rec.water_demand_mld)
            month_buckets[label] = {
                'period': label,
                'supply_mld': round(supply, 2),
                'demand_mld': round(demand, 2),
                'gap_mld': round(max(0.0, demand - supply), 2),
            }

        trend = list(month_buckets.values())
        latest = trend[-1] if trend else {'supply_mld': 0.0, 'demand_mld': 0.0, 'gap_mld': 0.0}

        zone_breakdown = []
        seen = set()
        for rec in base_qs.order_by('-recorded_at'):
            if rec.location_id in seen:
                continue
            seen.add(rec.location_id)
            supply = float(rec.water_supply_mld)
            demand = float(rec.water_demand_mld)
            gap = round(max(0.0, demand - supply), 2)
            coverage_pct = round((supply / demand) * 100.0, 1) if demand > 0 else None
            zone_breakdown.append(
                {
                    'location_id': str(rec.location_id),
                    'location_name': rec.location.name,
                    'resolution': rec.spatial_resolution,
                    'supply_mld': round(supply, 2),
                    'demand_mld': round(demand, 2),
                    'gap_mld': gap,
                    'supply_coverage_pct': coverage_pct,
                    'risk_score': None,
                    'risk_level': None,
                    'observation_only': True,
                }
            )

        reservoirs = []
        supply_summary_path = Path('/gis_data/processed/chennai_supply_reservoirs.json')
        if not any(r.is_mock for r in records) and supply_summary_path.exists():
            try:
                supply_doc = json.loads(supply_summary_path.read_text(encoding='utf-8'))
                reservoirs = supply_doc.get('reservoirs', [])
            except Exception:
                reservoirs = []

        any_mock = any(r.is_mock for r in records)
        source_obj = records[0].dataset_source if records else None
        return Response(
            {
                'location_id': location_id or (str(records[0].location_id) if records else None),
                'spatial_resolution': records[0].spatial_resolution if records else 'city',
                'unit': 'MLD',
                'latest_supply_mld': latest['supply_mld'],
                'latest_demand_mld': latest['demand_mld'],
                'latest_gap_mld': latest['gap_mld'],
                'trend': trend,
                'zone_breakdown': zone_breakdown,
                'reservoirs': reservoirs,
                'resolution_notice': (
                    'Macro city/six-reservoir supply resolution only. Ward-level piped demand and '
                    'consumption logs are unavailable publicly and are not fabricated.'
                ) if not any_mock else None,
                'is_mock': any_mock,
                'data_source': 'mock' if any_mock else (source_obj.source_organization if source_obj else 'database'),
                'provenance': {
                    'source': source_obj.source_organization if source_obj else 'Database',
                    'date': str(source_obj.dataset_date) if source_obj else '',
                    'licence': source_obj.licence if source_obj else '',
                },
            }
        )


class ScarcityPredictView(APIView):
    """Location-first urban water scarcity predictor endpoint."""

    permission_classes = [AnalystOrDemoWritePermission]

    def post(self, request):
        serializer = ScarcityPredictRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        validated = serializer.validated_data

        try:
            location = Location.objects.get(pk=validated['location_id'])
        except Location.DoesNotExist:
            return api_error_response(
                'not_found',
                'Target location not found.',
                http_status=status.HTTP_404_NOT_FOUND,
            )

        latest_env = EnvironmentalData.objects.filter(location=location).order_by('-recorded_at').first()
        overrides = validated.get('overrides', {})

        supply = overrides.get(
            'water_supply_mld',
            float(latest_env.water_supply_mld) if (latest_env and latest_env.water_supply_mld is not None) else None,
        )
        demand = overrides.get(
            'water_demand_mld',
            float(latest_env.water_demand_mld) if (latest_env and latest_env.water_demand_mld is not None) else None,
        )
        population = overrides.get('population', location.population or 100000)
        rainfall = overrides.get(
            'rainfall_mm',
            float(latest_env.rainfall_mm) if (latest_env and latest_env.rainfall_mm is not None) else 120.0,
        )

        missing = {}
        if supply is None:
            missing['water_supply_mld'] = ['No stored supply record and no override provided.']
        if demand is None:
            missing['water_demand_mld'] = ['No stored demand record and no override provided.']
        if missing:
            return api_error_response(
                'missing_domain_features',
                'Required scarcity features are missing for this location.',
                missing,
                http_status=status.HTTP_422_UNPROCESSABLE_ENTITY,
            )

        resolution = latest_env.spatial_resolution if latest_env else location.location_type
        if resolution == 'city':
            resolution = 'zone'

        input_data = {
            'location_id': str(location.id),
            'city': location.city,
            'analysis_resolution': resolution,
            'water_supply_mld': float(supply),
            'water_demand_mld': float(demand),
            'population': int(population),
            'rainfall_mm': float(rainfall),
            'horizon_days': validated['horizon_days'],
        }
        provenance = {
            'environmental_record_id': str(latest_env.id) if latest_env else None,
            'dataset_source': latest_env.dataset_source.name if latest_env else 'scenario_override',
            'overrides_applied': sorted(overrides.keys()),
        }

        try:
            pred, _ = execute_and_persist_prediction(
                module='scarcity',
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

        data = PredictionSerializer(pred).data
        data['supply_demand_gap_mld'] = data['predicted_value']
        return Response(data, status=status.HTTP_201_CREATED)
