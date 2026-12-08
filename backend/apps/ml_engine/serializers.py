from rest_framework import serializers
from .models import ModelVersion, Prediction


class ModelVersionSerializer(serializers.ModelSerializer):
    class Meta:
        model = ModelVersion
        fields = (
            'id',
            'module',
            'version',
            'algorithm',
            'supported_resolution',
            'supports_confidence',
            'evaluation_metrics',
            'is_active',
            'trained_at',
            'registered_at',
        )


class PredictionSerializer(serializers.ModelSerializer):
    location_name = serializers.CharField(source='location.name', read_only=True)
    city = serializers.CharField(source='location.city', read_only=True)
    unit = serializers.CharField(source='prediction_unit', read_only=True)
    model_version = serializers.SerializerMethodField()
    provisional_thresholds = serializers.SerializerMethodField()

    class Meta:
        model = Prediction
        fields = (
            'id',
            'module',
            'location_id',
            'location_name',
            'city',
            'analysis_resolution',
            'predicted_value',
            'unit',
            'prediction_unit',
            'risk_score',
            'risk_level',
            'provisional_thresholds',
            'confidence_score',
            'model_version',
            'input_provenance',
            'horizon_days',
            'target_date',
            'warnings',
            'is_mock',
            'created_at',
        )

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data['predicted_value'] = (
            float(instance.predicted_value) if instance.predicted_value is not None else None
        )
        data['risk_score'] = float(instance.risk_score)
        data['confidence_score'] = (
            float(instance.confidence_score) if instance.confidence_score is not None else None
        )
        return data

    def get_model_version(self, obj):
        if obj.model_version_id:
            return obj.model_version.version
        return 'mock-stub-v0' if obj.is_mock else 'unregistered'

    def get_provisional_thresholds(self, obj):
        return True
