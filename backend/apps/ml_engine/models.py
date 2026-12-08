import uuid
from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from apps.locations.models import DatasetSource, Location


class ModelVersion(models.Model):
    """Registry of Member 1 trained ML models across the four water risk modules."""

    MODULE_CHOICES = [
        ('groundwater', 'Groundwater Depletion'),
        ('scarcity', 'Water Scarcity'),
        ('flooding', 'Urban Flood Susceptibility'),
        ('contamination', 'Water Contamination'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    module = models.CharField(max_length=30, choices=MODULE_CHOICES)
    version = models.CharField(max_length=50)
    algorithm = models.CharField(max_length=100)
    supported_resolution = models.CharField(
        max_length=30, choices=DatasetSource.RESOLUTION_CHOICES
    )
    supports_confidence = models.BooleanField(default=False)
    artifact_path = models.CharField(max_length=255, blank=True, default='')
    feature_schema = models.JSONField(default=dict, blank=True)
    evaluation_metrics = models.JSONField(default=dict, blank=True)
    is_active = models.BooleanField(default=False)
    trained_at = models.DateTimeField(null=True, blank=True)
    registered_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'ml_engine_modelversion'
        ordering = ['-registered_at']
        constraints = [
            models.UniqueConstraint(fields=['module', 'version'], name='uniq_model_module_version'),
        ]

    def __str__(self):
        return f'{self.module}:{self.version} (active={self.is_active})'


class Prediction(models.Model):
    """Persists prediction outputs separately from historical observations with provenance."""

    RISK_LEVEL_CHOICES = [
        ('low', 'Low'),
        ('moderate', 'Moderate'),
        ('high', 'High'),
        ('critical', 'Critical'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    module = models.CharField(max_length=30, choices=ModelVersion.MODULE_CHOICES)
    location = models.ForeignKey(
        Location,
        on_delete=models.CASCADE,
        related_name='predictions',
    )
    model_version = models.ForeignKey(
        ModelVersion,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='predictions',
    )
    requested_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='predictions_requested',
    )
    analysis_resolution = models.CharField(
        max_length=30, choices=DatasetSource.RESOLUTION_CHOICES
    )
    input_snapshot = models.JSONField(default=dict)
    input_provenance = models.JSONField(default=dict)
    predicted_value = models.DecimalField(max_digits=12, decimal_places=4, null=True, blank=True)
    prediction_unit = models.CharField(max_length=32)
    risk_score = models.DecimalField(
        max_digits=5,
        decimal_places=4,
        validators=[MinValueValidator(0), MaxValueValidator(1)],
    )
    risk_level = models.CharField(max_length=20, choices=RISK_LEVEL_CHOICES)
    confidence_score = models.DecimalField(
        max_digits=5,
        decimal_places=4,
        null=True,
        blank=True,
        validators=[MinValueValidator(0), MaxValueValidator(1)],
    )
    target_date = models.DateField(null=True, blank=True)
    horizon_days = models.IntegerField(null=True, blank=True, validators=[MinValueValidator(0)])
    warnings = models.JSONField(default=list, blank=True)
    is_mock = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'ml_engine_prediction'
        ordering = ['-created_at']
        indexes = [
            models.Index(
                fields=['module', 'location', '-created_at'],
                name='idx_pred_mod_loc_created',
            ),
        ]

    def __str__(self):
        return f'{self.module} @ {self.location.code} -> {self.risk_level} (mock={self.is_mock})'
