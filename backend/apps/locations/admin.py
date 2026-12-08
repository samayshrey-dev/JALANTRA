from django.contrib.gis import admin
from .models import DatasetSource, Location


@admin.register(DatasetSource)
class DatasetSourceAdmin(admin.ModelAdmin):
    list_display = ('name', 'module', 'spatial_resolution', 'dataset_date', 'licence', 'is_mock')
    list_filter = ('module', 'spatial_resolution', 'is_mock')


@admin.register(Location)
class LocationAdmin(admin.GISModelAdmin):
    list_display = ('code', 'name', 'location_type', 'city', 'is_mock')
    list_filter = ('city', 'location_type', 'is_mock')
    search_fields = ('code', 'name')
