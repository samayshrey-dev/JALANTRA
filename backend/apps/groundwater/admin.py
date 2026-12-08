from django.contrib import admin
from .models import GroundwaterData


@admin.register(GroundwaterData)
class GroundwaterDataAdmin(admin.ModelAdmin):
    list_display = ('location', 'water_table_depth_m', 'spatial_resolution', 'recorded_at', 'is_mock')
    list_filter = ('spatial_resolution', 'is_mock')
