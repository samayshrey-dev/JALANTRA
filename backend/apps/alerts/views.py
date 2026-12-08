from django.conf import settings
from django.db import transaction
from django.utils import timezone
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.contamination.models import WaterQualityData
from jalnetra_backend.exceptions import api_error_response
from jalnetra_backend.pagination import JalnetraPagination
from jalnetra_backend.permissions import AnalystOrDemoWritePermission, IsAdminRole
from jalnetra_backend.validators import (
    ALLOWED_ALERT_SEVERITIES,
    ALLOWED_ALERT_STATUSES,
    ALLOWED_MODULES,
    validate_bool_param,
    validate_date_range,
    validate_enum_param,
    validate_uuid_param,
)
from .models import Alert, AlertAuditLog
from .serializers import AlertSerializer, AlertTransitionSerializer


def sync_verified_observation_alerts(city='Chennai'):
    """
    Create idempotent BIS IS 10500:2012 exceedance screening alerts strictly from real
    station WaterQualityData records (Nitrate > 45 mg/L max limit or TDS > 2000 mg/L
    permissible limit). Never creates mock or predicted incidents.
    """
    latest_samples = (
        WaterQualityData.objects.select_related('location', 'dataset_source')
        .filter(location__city__iexact=city, is_mock=False)
        .order_by('location_id', '-sampled_at')
        .distinct('location_id')
    )
    created_count = 0
    for sample in latest_samples:
        exceedances = []
        severity = 'warning'
        if sample.nitrate_mg_l is not None and float(sample.nitrate_mg_l) > 45.0:
            exceedances.append(f'Nitrate {float(sample.nitrate_mg_l):.1f} mg/L (> 45 mg/L BIS max limit)')
            severity = 'high'
        if sample.tds_mg_l is not None and float(sample.tds_mg_l) > 2000.0:
            exceedances.append(f'TDS {float(sample.tds_mg_l):.0f} mg/L (> 2000 mg/L BIS permissible limit)')
            severity = 'high'
        if not exceedances:
            continue

        ref_tag = f'BIS-IS10500:{sample.id}'
        if Alert.objects.filter(source_reference=ref_tag).exists():
            continue

        title = f'{sample.location.name}: Measured Parameter Above BIS Reference'
        msg = (
            f"Station observation on {sample.sampled_at:%Y-%m-%d} ({sample.dataset_source.name}) "
            f"recorded {'; '.join(exceedances)}. Requires laboratory confirmation; does not assess tap potability."
        )
        alert = Alert.objects.create(
            module='contamination',
            location=sample.location,
            prediction=None,
            severity=severity,
            title=title[:200],
            message=msg,
            status='active',
            source_type='observation_rule',
            source_reference=ref_tag,
            is_mock=False,
        )
        AlertAuditLog.objects.create(
            alert=alert,
            action='created',
            previous_status='',
            new_status='active',
            note=f'Generated from {sample.dataset_source.source_organization} observation ({sample.sampled_at:%Y-%m-%d}).',
        )
        created_count += 1
    return created_count


class AlertListView(APIView):
    """List paginated, filterable alerts isolating real records from mock fixtures."""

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
        location_id = validate_uuid_param(request.query_params.get('location_id'), 'location_id')
        dt_from, dt_to = validate_date_range(
            request.query_params.get('from'),
            request.query_params.get('to'),
        )
        include_mock = validate_bool_param(
            request.query_params.get('include_mock'), 'include_mock', default=False
        )

        qs = (
            Alert.objects.select_related(
                'location',
                'acknowledged_by',
                'prediction',
                'prediction__model_version',
            )
            .prefetch_related('audit_logs__actor')
            .filter(location__city__iexact=city)
        )
        if not include_mock and qs.filter(is_mock=False).exists():
            qs = qs.filter(is_mock=False)

        if module and module != 'all':
            qs = qs.filter(module=module)
        if severity and severity != 'all':
            qs = qs.filter(severity=severity)
        if location_id:
            qs = qs.filter(location_id=location_id)
        if dt_from:
            qs = qs.filter(created_at__date__gte=dt_from)
        if dt_to:
            qs = qs.filter(created_at__date__lte=dt_to)

        status_counts = {
            'total': qs.count(),
            'active': qs.filter(status='active').count(),
            'acknowledged': qs.filter(status='acknowledged').count(),
            'resolved': qs.filter(status='resolved').count(),
        }

        if status_filter and status_filter != 'all':
            qs = qs.filter(status=status_filter)

        paginator = self.pagination_class()
        page_items = paginator.paginate_queryset(qs, request, view=self)
        any_mock = any(a.is_mock for a in page_items)
        return paginator.get_paginated_envelope(
            AlertSerializer(page_items, many=True).data,
            extra_metadata={
                'study_city': city,
                'status_counts': status_counts,
                'is_mock': any_mock,
                'data_source': 'mock' if any_mock else 'database',
            },
        )


class AlertDetailView(APIView):
    """Retrieve full alert details, provenance, prediction summary, and audit history."""

    def get(self, request, pk):
        try:
            alert = (
                Alert.objects.select_related(
                    'location',
                    'acknowledged_by',
                    'prediction',
                    'prediction__model_version',
                )
                .prefetch_related('audit_logs__actor')
                .get(pk=pk)
            )
        except (Alert.DoesNotExist, ValueError):
            return api_error_response(
                'not_found',
                'Alert not found.',
                http_status=status.HTTP_404_NOT_FOUND,
            )
        return Response(AlertSerializer(alert).data)


class AlertAcknowledgeView(APIView):
    """Acknowledge an active screening alert and append immutable audit entry."""

    permission_classes = [AnalystOrDemoWritePermission]

    def patch(self, request, pk):
        serializer = AlertTransitionSerializer(data=request.data or {})
        serializer.is_valid(raise_exception=True)
        note = serializer.validated_data.get('note', '').strip()

        try:
            alert = Alert.objects.select_related(
                'location', 'acknowledged_by', 'prediction__model_version'
            ).get(pk=pk)
        except (Alert.DoesNotExist, ValueError):
            return api_error_response(
                'not_found',
                'Alert not found.',
                http_status=status.HTTP_404_NOT_FOUND,
            )

        with transaction.atomic():
            if alert.status == 'active':
                prev = alert.status
                alert.status = 'acknowledged'
                alert.acknowledged_at = timezone.now()
                actor = request.user if getattr(request.user, 'is_authenticated', False) else None
                if actor:
                    alert.acknowledged_by = actor
                alert.save(update_fields=['status', 'acknowledged_at', 'acknowledged_by'])
                AlertAuditLog.objects.create(
                    alert=alert,
                    action='acknowledged',
                    actor=actor,
                    previous_status=prev,
                    new_status='acknowledged',
                    note=note,
                )

        alert.refresh_from_db()
        return Response(AlertSerializer(alert).data)


class AlertResolveView(APIView):
    """Resolve an alert into audit archive and append immutable audit entry."""

    permission_classes = [AnalystOrDemoWritePermission]

    def patch(self, request, pk):
        serializer = AlertTransitionSerializer(data=request.data or {})
        serializer.is_valid(raise_exception=True)
        note = serializer.validated_data.get('note', '').strip()

        try:
            alert = Alert.objects.select_related(
                'location', 'acknowledged_by', 'prediction__model_version'
            ).get(pk=pk)
        except (Alert.DoesNotExist, ValueError):
            return api_error_response(
                'not_found',
                'Alert not found.',
                http_status=status.HTTP_404_NOT_FOUND,
            )

        with transaction.atomic():
            if alert.status != 'resolved':
                prev = alert.status
                alert.status = 'resolved'
                alert.resolved_at = timezone.now()
                if not alert.acknowledged_at:
                    alert.acknowledged_at = alert.resolved_at
                actor = request.user if getattr(request.user, 'is_authenticated', False) else None
                if actor and not alert.acknowledged_by:
                    alert.acknowledged_by = actor
                alert.save(
                    update_fields=['status', 'resolved_at', 'acknowledged_at', 'acknowledged_by']
                )
                AlertAuditLog.objects.create(
                    alert=alert,
                    action='resolved',
                    actor=actor,
                    previous_status=prev,
                    new_status='resolved',
                    note=note,
                )

        alert.refresh_from_db()
        return Response(AlertSerializer(alert).data)


class AlertSyncObservationsView(APIView):
    """Admin-only trigger to evaluate verified BIS threshold exceedances into Alert rows."""

    permission_classes = [IsAdminRole]

    def post(self, request):
        city = request.data.get('city') or settings.JALNETRA_CONFIG['DEFAULT_STUDY_CITY']
        created = sync_verified_observation_alerts(city=city)
        return Response({'study_city': city, 'created_alerts': created}, status=status.HTTP_200_OK)
