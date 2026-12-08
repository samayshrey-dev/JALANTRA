from django.conf import settings
from django.utils import timezone
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from jalnetra_backend.exceptions import api_error_response
from jalnetra_backend.pagination import JalnetraPagination
from jalnetra_backend.permissions import AnalystOrDemoWritePermission
from jalnetra_backend.validators import (
    ALLOWED_ALERT_SEVERITIES,
    ALLOWED_ALERT_STATUSES,
    ALLOWED_MODULES,
    validate_bool_param,
    validate_enum_param,
)
from .models import Alert
from .serializers import AlertSerializer


class AlertListView(APIView):
    """List paginated, filterable alerts isolating real records from mock alerts."""

    pagination_class = JalnetraPagination

    def get(self, request):
        city = request.query_params.get('city', settings.JALNETRA_CONFIG['DEFAULT_STUDY_CITY'])
        status_filter = validate_enum_param(
            request.query_params.get('status'),
            ALLOWED_ALERT_STATUSES,
            'status',
            allow_all=True,
        )
        severity = validate_enum_param(
            request.query_params.get('severity'),
            ALLOWED_ALERT_SEVERITIES,
            'severity',
            allow_all=True,
        )
        module = validate_enum_param(
            request.query_params.get('module'),
            ALLOWED_MODULES,
            'module',
            allow_all=True,
        )
        include_mock = validate_bool_param(
            request.query_params.get('include_mock'), 'include_mock', default=False
        )

        qs = Alert.objects.select_related('location').filter(location__city__iexact=city)
        if not include_mock and qs.filter(is_mock=False).exists():
            qs = qs.filter(is_mock=False)
        if status_filter and status_filter != 'all':
            qs = qs.filter(status=status_filter)
        if severity and severity != 'all':
            qs = qs.filter(severity=severity)
        if module and module != 'all':
            qs = qs.filter(module=module)

        paginator = self.pagination_class()
        page_items = paginator.paginate_queryset(qs, request, view=self)
        any_mock = any(a.is_mock for a in page_items)
        return paginator.get_paginated_envelope(
            AlertSerializer(page_items, many=True).data,
            extra_metadata={
                'is_mock': any_mock,
                'data_source': 'mock' if any_mock else 'database',
            },
        )


class AlertAcknowledgeView(APIView):
    """Acknowledge an active screening alert."""

    permission_classes = [AnalystOrDemoWritePermission]

    def patch(self, request, pk):
        try:
            alert = Alert.objects.select_related('location').get(pk=pk)
        except (Alert.DoesNotExist, ValueError):
            return api_error_response(
                'not_found',
                'Alert not found.',
                http_status=status.HTTP_404_NOT_FOUND,
            )

        if alert.status == 'active':
            alert.status = 'acknowledged'
            alert.acknowledged_at = timezone.now()
            if getattr(request.user, 'is_authenticated', False):
                alert.acknowledged_by = request.user
            alert.save(update_fields=['status', 'acknowledged_at', 'acknowledged_by'])

        return Response(AlertSerializer(alert).data)


class AlertResolveView(APIView):
    """Resolve an alert into audit archive."""

    permission_classes = [AnalystOrDemoWritePermission]

    def patch(self, request, pk):
        try:
            alert = Alert.objects.select_related('location').get(pk=pk)
        except (Alert.DoesNotExist, ValueError):
            return api_error_response(
                'not_found',
                'Alert not found.',
                http_status=status.HTTP_404_NOT_FOUND,
            )

        if alert.status != 'resolved':
            alert.status = 'resolved'
            alert.resolved_at = timezone.now()
            if not alert.acknowledged_at:
                alert.acknowledged_at = alert.resolved_at
            if getattr(request.user, 'is_authenticated', False) and not alert.acknowledged_by:
                alert.acknowledged_by = request.user
            alert.save(
                update_fields=['status', 'resolved_at', 'acknowledged_at', 'acknowledged_by']
            )

        return Response(AlertSerializer(alert).data)
