import uuid
from django.conf import settings
from django.db import models
from apps.locations.models import Location
from apps.ml_engine.models import ModelVersion, Prediction


class Alert(models.Model):
    """Risk threshold or observation-rule alert with acknowledge/resolve audit trail."""

    SEVERITY_CHOICES = [
        ('info', 'Info'),
        ('warning', 'Warning'),
        ('high', 'High'),
        ('critical', 'Critical'),
    ]

    STATUS_CHOICES = [
        ('active', 'Active'),
        ('acknowledged', 'Acknowledged'),
        ('resolved', 'Resolved'),
    ]

    SOURCE_TYPE_CHOICES = [
        ('ml_prediction', 'ML Prediction'),
        ('observation_rule', 'Measured Observation Rule'),
        ('demo_fixture', 'Demo Mock Fixture'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    module = models.CharField(max_length=30, choices=ModelVersion.MODULE_CHOICES)
    location = models.ForeignKey(
        Location,
        on_delete=models.CASCADE,
        related_name='alerts',
    )
    prediction = models.ForeignKey(
        Prediction,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='alerts',
    )
    severity = models.CharField(max_length=20, choices=SEVERITY_CHOICES)
    title = models.CharField(max_length=200)
    message = models.TextField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='active')
    source_type = models.CharField(
        max_length=30,
        choices=SOURCE_TYPE_CHOICES,
        default='demo_fixture',
    )
    source_reference = models.CharField(max_length=255, blank=True, default='')
    acknowledged_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='acknowledged_alerts',
    )
    acknowledged_at = models.DateTimeField(null=True, blank=True)
    resolved_at = models.DateTimeField(null=True, blank=True)
    is_mock = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'alerts_alert'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['status', 'severity', '-created_at'], name='idx_alert_stat_sev'),
            models.Index(fields=['is_mock', 'status', '-created_at'], name='idx_alert_mock_stat'),
        ]

    def __str__(self):
        return f'[{self.severity}] {self.title} ({self.status})'


class AlertAuditLog(models.Model):
    """Immutable audit log of alert lifecycle transitions and operator notes."""

    ACTION_CHOICES = [
        ('created', 'Created'),
        ('acknowledged', 'Acknowledged'),
        ('resolved', 'Resolved'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    alert = models.ForeignKey(
        Alert,
        on_delete=models.CASCADE,
        related_name='audit_logs',
    )
    action = models.CharField(max_length=20, choices=ACTION_CHOICES)
    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='alert_audit_actions',
    )
    previous_status = models.CharField(max_length=20, blank=True, default='')
    new_status = models.CharField(max_length=20)
    note = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'alerts_auditlog'
        ordering = ['created_at']

    def __str__(self):
        return f'{self.alert_id}: {self.action} -> {self.new_status}'
