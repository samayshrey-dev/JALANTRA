from django.contrib import admin
from .models import ModelVersion, Prediction


@admin.register(ModelVersion)
class ModelVersionAdmin(admin.ModelAdmin):
    list_display = ('module', 'version', 'algorithm', 'supported_resolution', 'supports_confidence', 'is_active')
    list_filter = ('module', 'is_active')


@admin.register(Prediction)
class PredictionAdmin(admin.ModelAdmin):
    list_display = ('module', 'location', 'risk_level', 'risk_score', 'confidence_score', 'is_mock', 'created_at')
    list_filter = ('module', 'risk_level', 'is_mock')
