import json
from collections import OrderedDict
from pathlib import Path
from django.conf import settings
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.analytics.models import EnvironmentalData
from apps.locations.models import DatasetSource, Location
from apps.ml_engine.interfaces import execute_and_persist_prediction
from apps.ml_engine.serializers import PredictionSerializer
from jalnetra_backend.exceptions import api_error_response
from jalnetra_backend.permissions import AnalystOrDemoWritePermission
from jalnetra_backend.validators import validate_bool_param, validate_uuid_param
from .serializers import ScarcityPredictRequestSerializer

CITY_SCARCITY_LIMITATION = (
    'Macro city / six-reservoir supply resolution only (Poondi, Cholavaram, Puzhal/Red Hills, '
    'Kannankottai Thervoy Kandigai, Chembarambakkam, Veeranam). Ward- or zone-level piped '
    'consumption, leakage, and tanker logs are unavailable publicly and are never fabricated.'
)


def _load_reservoir_payload():
    """Load verified CMWSSB 6-reservoir snapshot & compute macro supply-capacity indicators."""
    path = Path('/gis_data/processed/chennai_supply_reservoirs.json')
    if not path.exists():
        return [], {}
    try:
        doc = json.loads(path.read_text(encoding='utf-8'))
    except Exception:
        return [], {}

    raw_reservoirs = doc.get('reservoirs', [])
    total_storage = float(doc.get('total_storage_mcft') or 0.0)
    total_capacity = float(doc.get('total_capacity_mcft') or 0.0)
    outflow_mld = float(doc.get('reservoir_outflow_mld') or 0.0)
    wtp_cap_mld = float(doc.get('wtp_total_installed_capacity_mld') or 0.0)
    demand_ref_mld = float(doc.get('adb_2027_demand_projection_mld') or 0.0)

    reservoirs = []
    total_inflow_cusecs = 0.0
    total_outflow_cusecs = 0.0
    for r in raw_reservoirs:
        st_mcft = float(r.get('storage_mcft') or 0.0)
        inflow_c = float(r.get('inflow_cusecs') or 0.0)
        outflow_c = float(r.get('outflow_cusecs') or 0.0)
        total_inflow_cusecs += inflow_c
        total_outflow_cusecs += outflow_c
        item = dict(r)
        item['storage_share_pct'] = (
            round((st_mcft / total_storage) * 100.0, 1) if total_storage > 0 else None
        )
        reservoirs.append(item)

    # 1 mcft = 28.3168466 million litres
    days_storage = (
        round((total_storage * 28.3168466) / outflow_mld, 1)
        if (total_storage > 0 and outflow_mld > 0)
        else None
    )
    summary = {
        'observation_date': doc.get('observation_date'),
        'spatial_resolution': doc.get('spatial_resolution', 'city'),
        'reservoir_count': len(reservoirs),
        'total_storage_mcft': round(total_storage, 2),
        'total_capacity_mcft': round(total_capacity, 2),
        'storage_pct': round(doc.get('storage_pct') or 0.0, 2),
        'total_inflow_cusecs': round(total_inflow_cusecs, 2),
        'total_outflow_cusecs': round(total_outflow_cusecs, 2),
        'reservoir_outflow_mld': round(outflow_mld, 2),
        'wtp_total_installed_capacity_mld': round(wtp_cap_mld, 2),
        'wtp_utilization_pct': (
            round((outflow_mld / wtp_cap_mld) * 100.0, 1) if wtp_cap_mld > 0 else None
        ),
        'city_demand_reference_mld': round(demand_ref_mld, 2),
        'net_supply_balance_mld': round(outflow_mld - demand_ref_mld, 2),
        'estimated_days_of_storage_at_current_outflow': days_storage,
        'days_of_storage_basis': 'total_storage_mcft * 28.3168466 ML/mcft / reservoir_outflow_mld (static snapshot, excludes evaporation/future inflow)',
    }
    return reservoirs, summary


class ScarcityReservoirsView(APIView):
    """Dedicated city/six-reservoir macro water storage and WTP capacity endpoint."""

    def get(self, request):
        city = request.query_params.get('city', settings.JALNETRA_CONFIG['DEFAULT_STUDY_CITY'])
        reservoirs, summary = _load_reservoir_payload()
        source_obj = DatasetSource.objects.filter(module='scarcity', is_mock=False).first()
        return Response(
            {
                'study_city': city,
                'spatial_resolution': 'city',
                'is_mock': False,
                'resolution_limitation': CITY_SCARCITY_LIMITATION,
                'summary': summary,
                'reservoirs': reservoirs,
                'provenance': {
                    'source': source_obj.source_organization if source_obj else 'CMWSSB Lake Level',
                    'date': str(source_obj.dataset_date) if source_obj else summary.get('observation_date', ''),
                    'licence': source_obj.licence if source_obj else 'Public Portal Data',
                },
            }
        )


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
        any_mock = any(r.is_mock for r in records)

        # Keep real scarcity strictly at city/reservoir resolution (zero fabricated zone demand)
        zone_breakdown = []
        if any_mock:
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

        reservoirs, reservoir_summary = ([], {}) if any_mock else _load_reservoir_payload()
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
                'reservoir_summary': reservoir_summary,
                'resolution_notice': CITY_SCARCITY_LIMITATION if not any_mock else None,
                'resolution_limitation': CITY_SCARCITY_LIMITATION,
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
