import uuid
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from apps.locations.models import DatasetSource, Location


class WaterQualityData(models.Model):
    """Historical water-quality measurements with explicit lab verification provenance."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    location = models.ForeignKey(
        Location,
        on_delete=models.CASCADE,
        related_name='water_quality_records',
    )
    dataset_source = models.ForeignKey(
        DatasetSource,
        on_delete=models.PROTECT,
        related_name='water_quality_records',
    )
    sampled_at = models.DateTimeField()
    spatial_resolution = models.CharField(
        max_length=30,
        choices=DatasetSource.RESOLUTION_CHOICES,
    )
    ph = models.DecimalField(
        max_digits=4,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(0), MaxValueValidator(14)],
    )
    tds_mg_l = models.DecimalField(
        max_digits=9, decimal_places=2, null=True, blank=True, validators=[MinValueValidator(0)]
    )
    turbidity_ntu = models.DecimalField(
        max_digits=8, decimal_places=2, null=True, blank=True, validators=[MinValueValidator(0)]
    )
    dissolved_oxygen_mg_l = models.DecimalField(
        max_digits=6, decimal_places=2, null=True, blank=True, validators=[MinValueValidator(0)]
    )
    nitrate_mg_l = models.DecimalField(
        max_digits=7, decimal_places=2, null=True, blank=True, validators=[MinValueValidator(0)]
    )
    fecal_coliform_cfu = models.DecimalField(
        max_digits=10, decimal_places=2, null=True, blank=True, validators=[MinValueValidator(0)]
    )
    heavy_metals_detected = models.JSONField(null=True, blank=True)
    lab_verified = models.BooleanField(default=False)
    source_reference = models.CharField(max_length=255, blank=True, default='')
    is_mock = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'contamination_waterqualitydata'
        ordering = ['-sampled_at']
        indexes = [
            models.Index(fields=['location', '-sampled_at'], name='idx_wq_loc_sampled'),
            models.Index(fields=['is_mock', '-sampled_at'], name='idx_wq_mock_sampled'),
            models.Index(fields=['location', 'is_mock', '-sampled_at'], name='idx_wq_loc_mock_samp'),
        ]

    def __str__(self):
        return f'{self.location.code} ({self.sampled_at:%Y-%m-%d}, lab={self.lab_verified})'
