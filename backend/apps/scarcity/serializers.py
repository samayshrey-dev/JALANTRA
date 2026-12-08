from rest_framework import serializers


class ScarcityOverridesSerializer(serializers.Serializer):
    water_supply_mld = serializers.FloatField(min_value=0, required=False)
    water_demand_mld = serializers.FloatField(min_value=0, required=False)
    population = serializers.IntegerField(min_value=1, required=False)
    rainfall_mm = serializers.FloatField(min_value=0, required=False)


class ScarcityPredictRequestSerializer(serializers.Serializer):
    location_id = serializers.UUIDField()
    horizon_days = serializers.IntegerField(min_value=1, max_value=365, default=30)
    overrides = ScarcityOverridesSerializer(required=False, default=dict)
