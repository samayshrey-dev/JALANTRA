from django.contrib import admin
from .models import EnvironmentalData


@admin.register(EnvironmentalData)
class EnvironmentalDataAdmin(admin.ModelAdmin):
    list_display = ('location', 'spatial_resolution', 'water_supply_mld', 'water_demand_mld', 'rainfall_mm', 'recorded_at', 'is_mock')
    list_filter = ('spatial_resolution', 'is_mock')
