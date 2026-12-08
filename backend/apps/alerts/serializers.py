from rest_framework import serializers
from .models import Alert


class AlertSerializer(serializers.ModelSerializer):
    location_name = serializers.CharField(source='location.name', read_only=True)
    data_source = serializers.SerializerMethodField()

    class Meta:
        model = Alert
        fields = (
            'id',
            'module',
            'location_id',
            'location_name',
            'prediction_id',
            'severity',
            'title',
            'message',
            'status',
            'acknowledged_by_id',
            'acknowledged_at',
            'resolved_at',
            'is_mock',
            'data_source',
            'created_at',
        )

    def get_data_source(self, obj):
        return 'mock' if obj.is_mock else 'database'
