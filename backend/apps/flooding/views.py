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
from jalnetra_backend.validators import (
    validate_bool_param,
    validate_enum_param,
    validate_uuid_param,
)
from .serializers import FloodSusceptibilityRequestSerializer

FLOOD_DISCLAIMER = (
    'Flood susceptibility mapping only; not a real-time flood forecast. '
    'Identifies terrain, drainage capacity, and impervious runoff vulnerability.'
)


def _elevation_tier(elev_m):
    if elev_m is None:
        return 'Unknown Elevation'
    if elev_m < 5.0:
        return 'Low-Lying (< 5m MSL)'
    if elev_m <= 10.0:
        return 'Moderate Elevation (5–10m MSL)'
    return 'Higher Terrain (> 10m MSL)'


class FloodFactorsView(APIView):
    """Static terrain, drainage capacity, and vulnerability factors keeping real & mock separate."""

    def get(self, request):
        city = request.query_params.get('city', settings.JALNETRA_CONFIG['DEFAULT_STUDY_CITY'])
        location_id = validate_uuid_param(request.query_params.get('location_id'), 'location_id')
        include_mock = validate_bool_param(
            request.query_params.get('include_mock'), 'include_mock', default=False
        )
        res_type = (
            validate_enum_param(
                request.query_params.get('resolution'),
                {'zone', 'ward'},
                field_name='resolution',
                allow_all=True,
            )
            or 'zone'
        )

        qs = EnvironmentalData.objects.select_related('location', 'dataset_source').filter(
            location__city__iexact=city,
            drainage_capacity_index__isnull=False,
        )
        has_real = qs.filter(is_mock=False).exists()
        if not include_mock and has_real:
            qs = qs.filter(is_mock=False)
            if res_type in ('zone', 'ward') and not location_id:
                qs = qs.filter(spatial_resolution=res_type)

        if location_id:
            loc_qs = qs.filter(location_id=location_id)
            if loc_qs.exists():
                qs = loc_qs

        factors = []
        tier_counts = {
            'Low-Lying (< 5m MSL)': 0,
            'Moderate Elevation (5–10m MSL)': 0,
            'Higher Terrain (> 10m MSL)': 0,
            'Unknown Elevation': 0,
        }
        records = list(qs.order_by('location_id', '-recorded_at').distinct('location_id'))
        for rec in records:
            elev = float(rec.location.elevation_m) if rec.location.elevation_m is not None else None
            drainage = float(rec.drainage_capacity_index)
            rain = float(rec.rainfall_mm) if rec.rainfall_mm is not None else None
            slope = float(rec.slope_deg) if rec.slope_deg is not None else None
            impervious = float(rec.impervious_surface_pct) if rec.impervious_surface_pct is not None else None
            tier = _elevation_tier(elev)
            tier_counts[tier] += 1

            factors.append(
                {
                    'location_id': str(rec.location_id),
                    'location_name': rec.location.name,
                    'elevation_m': elev,
                    'elevation_tier': tier,
                    'slope_deg': slope,
                    'drainage_capacity_index': drainage,
                    'impervious_surface_pct': impervious,
                    'rainfall_mm': rain,
                    'susceptibility_score': None,
                    'risk_level': None,
                    'observation_only': True,
                    'resolution': rec.spatial_resolution,
                    'source_reference': rec.source_reference,
                }
            )

        any_mock = any(r.is_mock for r in records)
        source_obj = records[0].dataset_source if records else None
        return Response(
            {
                'study_city': city,
                'disclaimer': FLOOD_DISCLAIMER,
                'factors': factors,
                'distribution': [
                    {'band': band_name, 'zones': count}
                    for band_name, count in tier_counts.items()
                    if count > 0 or band_name != 'Unknown Elevation'
                ],
                'is_mock': any_mock,
                'data_source': 'mock' if any_mock else (source_obj.source_organization if source_obj else 'database'),
                'provenance': {
                    'source': source_obj.source_organization if source_obj else 'Database',
                    'date': str(source_obj.dataset_date) if source_obj else '',
                    'licence': source_obj.licence if source_obj else '',
                },
            }
        )


class FloodSusceptibilityPredictView(APIView):
    """Evaluate terrain/rainfall susceptibility (explicitly NOT a live flood forecast)."""

    permission_classes = [AnalystOrDemoWritePermission]

    def post(self, request):
        serializer = FloodSusceptibilityRequestSerializer(data=request.data)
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

        rainfall = overrides.get(
            'rainfall_mm',
            float(latest_env.rainfall_mm) if (latest_env and latest_env.rainfall_mm is not None) else None,
        )
        elevation = overrides.get(
            'elevation_m',
            float(location.elevation_m) if location.elevation_m is not None else None,
        )
        slope = overrides.get(
            'slope_deg',
            float(latest_env.slope_deg) if (latest_env and latest_env.slope_deg is not None) else None,
        )
        drainage = overrides.get(
            'drainage_capacity_index',
            float(latest_env.drainage_capacity_index) if (latest_env and latest_env.drainage_capacity_index is not None) else None,
        )
        impervious = overrides.get(
            'impervious_surface_pct',
            float(latest_env.impervious_surface_pct) if (latest_env and latest_env.impervious_surface_pct is not None) else None,
        )

        missing = {}
        if rainfall is None:
            missing['rainfall_mm'] = ['No rainfall record stored and no override provided.']
        if elevation is None:
            missing['elevation_m'] = ['No location elevation stored and no override provided.']
        if slope is None:
            missing['slope_deg'] = ['No terrain slope stored and no override provided.']
        if drainage is None:
            missing['drainage_capacity_index'] = ['No drainage index stored and no override provided.']
        if impervious is None:
            missing['impervious_surface_pct'] = ['No impervious surface % stored and no override provided.']
        if missing:
            return api_error_response(
                'missing_domain_features',
                'Required flood susceptibility terrain features are missing for this location.',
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
            'rainfall_mm': float(rainfall),
            'elevation_m': float(elevation),
            'slope_deg': float(slope),
            'drainage_capacity_index': float(drainage),
            'impervious_surface_pct': float(impervious),
        }
        provenance = {
            'environmental_record_id': str(latest_env.id) if latest_env else None,
            'dataset_source': latest_env.dataset_source.name if latest_env else 'scenario_override',
            'overrides_applied': sorted(overrides.keys()),
        }

        try:
            pred, _ = execute_and_persist_prediction(
                module='flooding',
                location=location,
                input_data=input_data,
                input_provenance=provenance,
                requested_by=request.user,
            )
        except RuntimeError as exc:
            return api_error_response(
                'model_unavailable',
                str(exc),
                http_status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        data = PredictionSerializer(pred).data
        data['disclaimer'] = FLOOD_DISCLAIMER
        return Response(data, status=status.HTTP_201_CREATED)
