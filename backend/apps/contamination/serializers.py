from rest_framework import serializers


class ContaminationOverridesSerializer(serializers.Serializer):
    ph = serializers.FloatField(min_value=0, max_value=14, required=False)
    tds_mg_l = serializers.FloatField(min_value=0, required=False)
    turbidity_ntu = serializers.FloatField(min_value=0, required=False)
    dissolved_oxygen_mg_l = serializers.FloatField(min_value=0, required=False)
    nitrate_mg_l = serializers.FloatField(min_value=0, required=False)
    fecal_coliform_cfu = serializers.FloatField(min_value=0, allow_null=True, required=False)


class ContaminationAssessRequestSerializer(serializers.Serializer):
    location_id = serializers.UUIDField()
    sample_id = serializers.UUIDField(required=False)
    overrides = ContaminationOverridesSerializer(required=False, default=dict)
