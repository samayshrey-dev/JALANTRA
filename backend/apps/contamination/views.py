from collections import OrderedDict
from django.conf import settings
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.locations.models import Location
from apps.ml_engine.interfaces import execute_and_persist_prediction
from apps.ml_engine.serializers import PredictionSerializer
from jalnetra_backend.exceptions import api_error_response
from jalnetra_backend.permissions import AnalystOrDemoWritePermission
from jalnetra_backend.validators import validate_bool_param, validate_uuid_param
from .models import WaterQualityData
from .serializers import ContaminationAssessRequestSerializer

EVIDENCE_NOTICE = (
    'Displays station water-quality indicators only. Water is never declared safe or unsafe '
    'without validated laboratory evidence covering microbial and chemical drinking-water standards.'
)


def _describe_sample(sample):
    """Compute objective measured parameter counts and BIS/CPCB benchmark flags without risk scores."""
    measured = sum(
        val is not None
        for val in (
            sample.ph,
            sample.tds_mg_l,
            sample.turbidity_ntu,
            sample.dissolved_oxygen_mg_l,
            sample.nitrate_mg_l,
            sample.fecal_coliform_cfu,
        )
    )
    exceedances = []
    if sample.ph is not None and not (6.5 <= float(sample.ph) <= 8.5):
        exceedances.append('ph_outside_6_5_8_5')
    if sample.tds_mg_l is not None and float(sample.tds_mg_l) > 500.0:
        exceedances.append('tds_above_500_mg_l')
    if sample.turbidity_ntu is not None and float(sample.turbidity_ntu) > 5.0:
        exceedances.append('turbidity_above_5_ntu')
    if sample.nitrate_mg_l is not None and float(sample.nitrate_mg_l) > 45.0:
        exceedances.append('nitrate_above_45_mg_l')
    if sample.fecal_coliform_cfu is not None and float(sample.fecal_coliform_cfu) > 0.0:
        exceedances.append('fecal_coliform_present')
    return measured, exceedances


class ContaminationMeasurementsView(APIView):
    """Retrieve station water-quality observations keeping real & mock records strictly isolated."""

    def get(self, request):
        location_id = validate_uuid_param(request.query_params.get('location_id'), 'location_id')
        city = request.query_params.get('city', settings.JALNETRA_CONFIG['DEFAULT_STUDY_CITY'])
        include_mock = validate_bool_param(
            request.query_params.get('include_mock'), 'include_mock', default=False
        )

        base_qs = WaterQualityData.objects.select_related('location', 'dataset_source').filter(
            location__city__iexact=city
        )
        if not include_mock and base_qs.filter(is_mock=False).exists():
            base_qs = base_qs.filter(is_mock=False)

        qs = base_qs
        if location_id:
            loc_qs = qs.filter(location_id=location_id)
            if loc_qs.exists():
                qs = loc_qs

        records = list(qs.order_by('-sampled_at')[:80])
        samples = []
        for s in records:
            measured_count, exceedances = _describe_sample(s)
            samples.append(
                {
                    'id': str(s.id),
                    'location_id': str(s.location_id),
                    'location_name': s.location.name,
                    'sampled_at': s.sampled_at.isoformat(),
                    'ph': float(s.ph) if s.ph is not None else None,
                    'tds_mg_l': float(s.tds_mg_l) if s.tds_mg_l is not None else None,
                    'turbidity_ntu': float(s.turbidity_ntu) if s.turbidity_ntu is not None else None,
                    'dissolved_oxygen_mg_l': (
                        float(s.dissolved_oxygen_mg_l) if s.dissolved_oxygen_mg_l is not None else None
                    ),
                    'nitrate_mg_l': float(s.nitrate_mg_l) if s.nitrate_mg_l is not None else None,
                    'fecal_coliform_cfu': (
                        float(s.fecal_coliform_cfu) if s.fecal_coliform_cfu is not None else None
                    ),
                    'lab_verified': s.lab_verified,
                    'parameters_measured_count': measured_count,
                    'bis_reference_exceedances': exceedances,
                    'potability_status': (
                        'lab_record_available' if s.lab_verified else 'undetermined_insufficient_lab_evidence'
                    ),
                    'risk_score': None,
                    'risk_level': None,
                    'observation_only': True,
                    'spatial_resolution': s.spatial_resolution,
                    'is_mock': s.is_mock,
                    'data_source': 'mock' if s.is_mock else s.dataset_source.source_organization,
                }
            )

        month_buckets = OrderedDict()
        for s in reversed(records[:24]):
            label = s.sampled_at.strftime('%b %y') if not s.is_mock else s.sampled_at.strftime('%b')
            month_buckets[label] = {
                'month': label,
                'ph': float(s.ph) if s.ph is not None else None,
                'tds_mg_l': float(s.tds_mg_l) if s.tds_mg_l is not None else None,
                'turbidity_ntu': float(s.turbidity_ntu) if s.turbidity_ntu is not None else None,
                'dissolved_oxygen_mg_l': (
                    float(s.dissolved_oxygen_mg_l) if s.dissolved_oxygen_mg_l is not None else None
                ),
                'nitrate_mg_l': float(s.nitrate_mg_l) if s.nitrate_mg_l is not None else None,
            }

        any_mock = any(s.is_mock for s in records)
        source_obj = records[0].dataset_source if records else None
        return Response(
            {
                'study_city': city,
                'evidence_notice': EVIDENCE_NOTICE,
                'samples': samples,
                'trends': list(month_buckets.values()),
                'is_mock': any_mock,
                'data_source': 'mock' if any_mock else (source_obj.source_organization if source_obj else 'database'),
                'provenance': {
                    'source': source_obj.source_organization if source_obj else 'Database',
                    'date': str(source_obj.dataset_date) if source_obj else '',
                    'licence': source_obj.licence if source_obj else '',
                },
            }
        )


class ContaminationAssessView(APIView):
    """Evidence-backed water contamination screening endpoint."""

    permission_classes = [AnalystOrDemoWritePermission]

    def post(self, request):
        serializer = ContaminationAssessRequestSerializer(data=request.data)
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

        sample = None
        if validated.get('sample_id'):
            sample = WaterQualityData.objects.filter(
                pk=validated['sample_id'], location=location
            ).first()
            if not sample:
                return api_error_response(
                    'not_found',
                    'Referenced water quality sample not found for this location.',
                    http_status=status.HTTP_404_NOT_FOUND,
                )
        else:
            sample = WaterQualityData.objects.filter(location=location).order_by('-sampled_at').first()

        overrides = validated.get('overrides', {})
        ph = overrides.get('ph', float(sample.ph) if (sample and sample.ph is not None) else None)
        tds = overrides.get('tds_mg_l', float(sample.tds_mg_l) if (sample and sample.tds_mg_l is not None) else None)
        turbidity = overrides.get(
            'turbidity_ntu',
            float(sample.turbidity_ntu) if (sample and sample.turbidity_ntu is not None) else None,
        )
        do = overrides.get(
            'dissolved_oxygen_mg_l',
            float(sample.dissolved_oxygen_mg_l) if (sample and sample.dissolved_oxygen_mg_l is not None) else None,
        )
        nitrate = overrides.get(
            'nitrate_mg_l',
            float(sample.nitrate_mg_l) if (sample and sample.nitrate_mg_l is not None) else None,
        )
        coliform = overrides.get(
            'fecal_coliform_cfu',
            float(sample.fecal_coliform_cfu) if (sample and sample.fecal_coliform_cfu is not None) else None,
        )

        missing = {}
        for field_name, val in (
            ('ph', ph),
            ('tds_mg_l', tds),
            ('turbidity_ntu', turbidity),
            ('dissolved_oxygen_mg_l', do),
            ('nitrate_mg_l', nitrate),
        ):
            if val is None:
                missing[field_name] = [f'No stored {field_name} value and no override provided.']
        if missing:
            return api_error_response(
                'missing_domain_features',
                'Required water-quality indicators are missing for this location.',
                missing,
                http_status=status.HTTP_422_UNPROCESSABLE_ENTITY,
            )

        lab_verified = bool(sample.lab_verified) if (sample and not overrides) else False
        resolution = sample.spatial_resolution if sample else (
            'station' if location.location_type == 'station' else location.location_type
        )
        input_data = {
            'location_id': str(location.id),
            'city': location.city,
            'analysis_resolution': resolution,
            'ph': float(ph),
            'tds_mg_l': float(tds),
            'turbidity_ntu': float(turbidity),
            'dissolved_oxygen_mg_l': float(do),
            'nitrate_mg_l': float(nitrate),
            'fecal_coliform_cfu': float(coliform) if coliform is not None else None,
            'lab_verified': lab_verified,
        }
        provenance = {
            'water_quality_sample_id': str(sample.id) if sample else None,
            'lab_verified': lab_verified,
            'overrides_applied': sorted(overrides.keys()),
        }

        try:
            pred, _ = execute_and_persist_prediction(
                module='contamination',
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
        data['evidence_status'] = (
            'lab_verified'
            if lab_verified
            else ('unverified_mock' if pred.is_mock else 'unverified')
        )
        return Response(data, status=status.HTTP_201_CREATED)
