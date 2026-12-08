from django.conf import settings
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from jalnetra_backend.exceptions import api_error_response
from .models import ModelVersion, Prediction
from .serializers import ModelVersionSerializer, PredictionSerializer


class PredictionListView(APIView):
    """Auditable prediction history list separate from historical measurements."""

    def get(self, request):
        city = request.query_params.get('city', settings.JALNETRA_CONFIG['DEFAULT_STUDY_CITY'])
        module = request.query_params.get('module')
        location_id = request.query_params.get('location_id')
        risk_level = request.query_params.get('risk_level')
        is_mock = request.query_params.get('is_mock')

        qs = Prediction.objects.select_related('location', 'model_version').filter(
            location__city__iexact=city
        )
        if module and module != 'all':
            qs = qs.filter(module=module)
        if location_id:
            qs = qs.filter(location_id=location_id)
        if risk_level:
            qs = qs.filter(risk_level=risk_level)
        if is_mock in ('true', 'false'):
            qs = qs.filter(is_mock=(is_mock == 'true'))

        items = list(qs[:100])
        return Response(
            {
                'study_city': city,
                'count': len(items),
                'results': PredictionSerializer(items, many=True).data,
            }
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
