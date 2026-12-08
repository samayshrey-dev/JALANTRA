from rest_framework import serializers


class FloodOverridesSerializer(serializers.Serializer):
    rainfall_mm = serializers.FloatField(min_value=0, required=False)
    elevation_m = serializers.FloatField(required=False)
    slope_deg = serializers.FloatField(min_value=0, max_value=90, required=False)
    drainage_capacity_index = serializers.FloatField(min_value=0, max_value=1, required=False)
    impervious_surface_pct = serializers.FloatField(min_value=0, max_value=100, required=False)


class FloodSusceptibilityRequestSerializer(serializers.Serializer):
    location_id = serializers.UUIDField()
    overrides = FloodOverridesSerializer(required=False, default=dict)
