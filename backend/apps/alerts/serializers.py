from rest_framework import serializers
from .models import Alert, AlertAuditLog


class AlertAuditLogSerializer(serializers.ModelSerializer):
    actor_username = serializers.CharField(source='actor.username', read_only=True, default=None)
    actor_role = serializers.CharField(source='actor.role', read_only=True, default=None)

    class Meta:
        model = AlertAuditLog
        fields = (
            'id',
            'action',
            'actor_username',
            'actor_role',
            'previous_status',
            'new_status',
            'note',
            'created_at',
        )


class AlertTransitionSerializer(serializers.Serializer):
    note = serializers.CharField(max_length=500, required=False, allow_blank=True, default='')


class AlertSerializer(serializers.ModelSerializer):
    location_name = serializers.CharField(source='location.name', read_only=True)
    location_code = serializers.CharField(source='location.code', read_only=True)
    acknowledged_by_username = serializers.CharField(
        source='acknowledged_by.username', read_only=True, default=None
    )
    data_source = serializers.SerializerMethodField()
    prediction_summary = serializers.SerializerMethodField()
    audit_history = AlertAuditLogSerializer(source='audit_logs', many=True, read_only=True)

    class Meta:
        model = Alert
        fields = (
            'id',
            'module',
            'location_id',
            'location_code',
            'location_name',
            'prediction_id',
            'prediction_summary',
            'severity',
            'title',
            'message',
            'status',
            'source_type',
            'source_reference',
            'acknowledged_by_id',
            'acknowledged_by_username',
            'acknowledged_at',
            'resolved_at',
            'is_mock',
            'data_source',
            'audit_history',
            'created_at',
        )

    def get_data_source(self, obj):
        return 'mock' if obj.is_mock else 'database'

    def get_prediction_summary(self, obj):
        if not obj.prediction_id or not obj.prediction:
            return None
        p = obj.prediction
        return {
            'id': str(p.id),
            'model_version': p.model_version.version if p.model_version_id else ('mock-stub-v0' if p.is_mock else 'unregistered'),
            'risk_score': float(p.risk_score),
            'risk_level': p.risk_level,
            'confidence_score': float(p.confidence_score) if p.confidence_score is not None else None,
            'is_mock': p.is_mock,
            'created_at': p.created_at.isoformat(),
        }
