from rest_framework import serializers


class GroundwaterOverridesSerializer(serializers.Serializer):
    current_depth_m = serializers.FloatField(min_value=0, required=False)
    rainfall_mm = serializers.FloatField(min_value=0, required=False)
    extraction_rate_mld = serializers.FloatField(min_value=0, required=False)
    recharge_estimate_mm = serializers.FloatField(min_value=0, allow_null=True, required=False)


class GroundwaterPredictRequestSerializer(serializers.Serializer):
    location_id = serializers.UUIDField()
    horizon_days = serializers.IntegerField(min_value=1, max_value=365, default=30)
    overrides = GroundwaterOverridesSerializer(required=False, default=dict)
