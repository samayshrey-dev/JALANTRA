import uuid
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from apps.locations.models import DatasetSource, Location


class EnvironmentalData(models.Model):
    """Historical hydro-meteorological, terrain, and urban supply/demand records."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    location = models.ForeignKey(
        Location,
        on_delete=models.CASCADE,
        related_name='environmental_records',
    )
    dataset_source = models.ForeignKey(
        DatasetSource,
        on_delete=models.PROTECT,
        related_name='environmental_records',
    )
    recorded_at = models.DateTimeField()
    spatial_resolution = models.CharField(
        max_length=30,
        choices=DatasetSource.RESOLUTION_CHOICES,
    )
    rainfall_mm = models.DecimalField(
        max_digits=8, decimal_places=2, null=True, blank=True, validators=[MinValueValidator(0)]
    )
    temperature_c = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    humidity_pct = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(0), MaxValueValidator(100)],
    )
    water_supply_mld = models.DecimalField(
        max_digits=10, decimal_places=3, null=True, blank=True, validators=[MinValueValidator(0)]
    )
    water_demand_mld = models.DecimalField(
        max_digits=10, decimal_places=3, null=True, blank=True, validators=[MinValueValidator(0)]
    )
    slope_deg = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(0), MaxValueValidator(90)],
    )
    drainage_capacity_index = models.DecimalField(
        max_digits=4,
        decimal_places=3,
        null=True,
        blank=True,
        validators=[MinValueValidator(0), MaxValueValidator(1)],
    )
    impervious_surface_pct = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(0), MaxValueValidator(100)],
    )
    source_reference = models.CharField(max_length=255, blank=True, default='')
    is_mock = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'analytics_environmentaldata'
        ordering = ['-recorded_at']
        indexes = [
            models.Index(fields=['location', '-recorded_at'], name='idx_env_loc_recorded'),
            models.Index(fields=['is_mock', '-recorded_at'], name='idx_env_mock_recorded'),
            models.Index(fields=['location', 'is_mock', '-recorded_at'], name='idx_env_loc_mock_rec'),
        ]

    def __str__(self):
        return f'{self.location.code} @ {self.recorded_at:%Y-%m-%d}'
