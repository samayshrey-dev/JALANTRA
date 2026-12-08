import uuid
from django.conf import settings
from django.db import models
from apps.locations.models import Location
from apps.ml_engine.models import ModelVersion, Prediction


class Alert(models.Model):
    """Risk threshold or model-triggered alert with acknowledge/resolve audit trail."""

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
