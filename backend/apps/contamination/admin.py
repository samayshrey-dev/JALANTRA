from django.contrib import admin
from .models import WaterQualityData


@admin.register(WaterQualityData)
class WaterQualityDataAdmin(admin.ModelAdmin):
    list_display = ('location', 'ph', 'tds_mg_l', 'nitrate_mg_l', 'lab_verified', 'sampled_at', 'is_mock')
    list_filter = ('lab_verified', 'spatial_resolution', 'is_mock')
