import uuid
from django.core.validators import MinValueValidator
from django.db import models
from apps.locations.models import DatasetSource, Location


class GroundwaterData(models.Model):
    """Historical borewell/piezometer depth observations (never stores ML predictions)."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    location = models.ForeignKey(
        Location,
        on_delete=models.CASCADE,
        related_name='groundwater_records',
    )
    dataset_source = models.ForeignKey(
        DatasetSource,
        on_delete=models.PROTECT,
        related_name='groundwater_records',
    )
    recorded_at = models.DateTimeField()
    spatial_resolution = models.CharField(
        max_length=30,
        choices=DatasetSource.RESOLUTION_CHOICES,
    )
    water_table_depth_m = models.DecimalField(
        max_digits=7,
        decimal_places=3,
        validators=[MinValueValidator(0)],
    )
    aquifer_type = models.CharField(max_length=80, blank=True, default='')
    extraction_rate_mld = models.DecimalField(
        max_digits=10,
        decimal_places=3,
        null=True,
        blank=True,
        validators=[MinValueValidator(0)],
    )
    recharge_estimate_mm = models.DecimalField(
        max_digits=8,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(0)],
    )
    source_reference = models.CharField(max_length=255, blank=True, default='')
    is_mock = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'groundwater_groundwaterdata'
        ordering = ['-recorded_at']
        indexes = [
            models.Index(fields=['location', '-recorded_at'], name='idx_gw_loc_recorded'),
            models.Index(fields=['is_mock', '-recorded_at'], name='idx_gw_mock_recorded'),
            models.Index(fields=['location', 'is_mock', '-recorded_at'], name='idx_gw_loc_mock_rec'),
        ]

    def __str__(self):
        return f'{self.location.code}: {self.water_table_depth_m} m bgl'
