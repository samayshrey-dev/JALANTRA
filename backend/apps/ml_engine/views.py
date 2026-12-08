from django.conf import settings
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from jalnetra_backend.exceptions import api_error_response
from jalnetra_backend.pagination import JalnetraPagination
from jalnetra_backend.validators import (
    ALLOWED_MODULES,
    ALLOWED_RISK_LEVELS,
    validate_bool_param,
    validate_enum_param,
    validate_uuid_param,
)
from .models import ModelVersion, Prediction
from .serializers import ModelVersionSerializer, PredictionSerializer


class PredictionListView(APIView):
    """Paginated auditable prediction history list separate from historical measurements."""

    pagination_class = JalnetraPagination

    def get(self, request):
        city = request.query_params.get('city', settings.JALNETRA_CONFIG['DEFAULT_STUDY_CITY'])
        module = validate_enum_param(
            request.query_params.get('module'), ALLOWED_MODULES, 'module', allow_all=True
        )
        location_id = validate_uuid_param(request.query_params.get('location_id'), 'location_id')
        risk_level = validate_enum_param(
            request.query_params.get('risk_level'), ALLOWED_RISK_LEVELS, 'risk_level', allow_all=True
        )
        is_mock_raw = request.query_params.get('is_mock')
        is_mock_val = (
            validate_bool_param(is_mock_raw, 'is_mock')
            if is_mock_raw not in (None, '')
            else None
        )

        qs = Prediction.objects.select_related('location', 'model_version').filter(
            location__city__iexact=city
        )
        if module and module != 'all':
            qs = qs.filter(module=module)
        if location_id:
            qs = qs.filter(location_id=location_id)
        if risk_level and risk_level != 'all':
            qs = qs.filter(risk_level=risk_level)
        if is_mock_val is not None:
            qs = qs.filter(is_mock=is_mock_val)

        paginator = self.pagination_class()
        page_items = paginator.paginate_queryset(qs, request, view=self)
        return paginator.get_paginated_envelope(
            PredictionSerializer(page_items, many=True).data,
            extra_metadata={'study_city': city},
        )


class PredictionDetailView(APIView):
    def get(self, request, pk):
        try:
            pred = Prediction.objects.select_related('location', 'model_version').get(pk=pk)
        except (Prediction.DoesNotExist, ValueError):
            return api_error_response(
                'not_found',
                'Prediction record not found.',
                http_status=status.HTTP_404_NOT_FOUND,
            )
        return Response(PredictionSerializer(pred).data)


class MLHealthView(APIView):
    """Report model loading vs. mock_fallback status across all 4 predictors."""

    def get(self, request):
        allow_mock = settings.JALNETRA_CONFIG.get('ALLOW_MOCK_ML', False)
        modules = {}
        for module in ('groundwater', 'scarcity', 'flooding', 'contamination'):
            active = ModelVersion.objects.filter(module=module, is_active=True).first()
            if active:
                modules[module] = {
                    'status': 'loaded',
                    'active_model': ModelVersionSerializer(active).data,
                }
            elif allow_mock:
                modules[module] = {
                    'status': 'mock_fallback',
                    'model_version': 'mock-stub-v0',
                    'is_mock': True,
                    'confidence_score': None,
                }
            else:
                modules[module] = {'status': 'unavailable'}

        return Response(
            {
                'allow_mock_ml': allow_mock,
                'modules': modules,
            }
        )
