import uuid
from django.contrib.gis.db import models
from django.core.validators import MinValueValidator


class DatasetSource(models.Model):
    """Central provenance registry recording source, date, spatial resolution, and licence."""

    MODULE_CHOICES = [
        ('geography', 'Geography'),
        ('groundwater', 'Groundwater'),
        ('scarcity', 'Water Scarcity'),
        ('flooding', 'Flood Susceptibility'),
        ('contamination', 'Water Contamination'),
    ]

    RESOLUTION_CHOICES = [
        ('city', 'City'),
        ('district', 'District'),
        ('zone', 'Zone'),
        ('ward', 'Ward'),
        ('station', 'Station'),
        ('grid', 'Grid'),
    ]

    CLASSIFICATION_CHOICES = [
        ('real', 'Real Observation'),
        ('derived', 'Derived Product'),
        ('mock', 'Mock Fixture'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=150)
    module = models.CharField(max_length=30, choices=MODULE_CHOICES)
    source_organization = models.CharField(max_length=200)
    source_url = models.URLField(blank=True, default='')
    dataset_date = models.DateField()
    publication_date = models.DateField(null=True, blank=True)
    source_updated_date = models.DateField(null=True, blank=True)
    temporal_start = models.DateField(null=True, blank=True)
    temporal_end = models.DateField(null=True, blank=True)
    update_frequency = models.CharField(max_length=80, blank=True, default='')
    last_synced_at = models.DateTimeField(null=True, blank=True)
    geographic_coverage = models.CharField(max_length=180, blank=True, default='')
    data_classification = models.CharField(
        max_length=20, choices=CLASSIFICATION_CHOICES, default='real'
    )
    spatial_resolution = models.CharField(max_length=30, choices=RESOLUTION_CHOICES)
    licence = models.CharField(max_length=120)
    is_mock = models.BooleanField(default=False)
    notes = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'locations_datasetsource'
        ordering = ['-dataset_date', 'name']

    def __str__(self):
        return f'{self.name} ({self.spatial_resolution}, mock={self.is_mock})'


class Location(models.Model):
    """Hierarchical spatial entity anchored to EPSG:4326 (Chennai GCC default, multi-city ready)."""

    LOCATION_TYPE_CHOICES = [
        ('city', 'City'),
        ('district', 'District'),
        ('zone', 'Zone'),
        ('ward', 'Ward'),
        ('station', 'Station'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=150)
    code = models.CharField(max_length=64)
    location_type = models.CharField(max_length=20, choices=LOCATION_TYPE_CHOICES)
    city = models.CharField(max_length=100, default='Chennai')
    state = models.CharField(max_length=100, default='Tamil Nadu')
    country = models.CharField(max_length=100, default='India')
    parent = models.ForeignKey(
        'self',
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name='children',
    )
    boundary = models.MultiPolygonField(srid=4326, null=True, blank=True)
    centroid = models.PointField(srid=4326, null=True, blank=True)
    population = models.IntegerField(null=True, blank=True, validators=[MinValueValidator(0)])
    area_sq_km = models.DecimalField(max_digits=10, decimal_places=4, null=True, blank=True)
    elevation_m = models.DecimalField(max_digits=8, decimal_places=2, null=True, blank=True)
    supported_modules = models.JSONField(default=list, blank=True)
    dataset_source = models.ForeignKey(
        DatasetSource,
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name='locations',
    )
    is_mock = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'locations_location'
        ordering = ['city', 'location_type', 'code']
        constraints = [
            models.UniqueConstraint(
                fields=['city', 'location_type', 'code'],
                name='uniq_location_city_type_code',
            ),
        ]
        indexes = [
            models.Index(fields=['city', 'location_type', 'code'], name='idx_loc_city_type_code'),
            models.Index(fields=['city', 'is_mock', 'location_type'], name='idx_loc_city_mock_type'),
            models.Index(fields=['is_mock'], name='idx_loc_is_mock'),
        ]

    def __str__(self):
        return f'{self.name} [{self.location_type}]'
