from rest_framework import serializers
from .models import DatasetSource, Location


class DatasetSourceSerializer(serializers.ModelSerializer):
    class Meta:
        model = DatasetSource
        fields = (
            'id',
            'name',
            'module',
            'source_organization',
            'source_url',
            'dataset_date',
            'spatial_resolution',
            'licence',
            'is_mock',
            'notes',
            'created_at',
        )


class LocationSerializer(serializers.ModelSerializer):
    data_source = serializers.SerializerMethodField()
    has_geometry = serializers.SerializerMethodField()

    class Meta:
        model = Location
        fields = (
            'id',
            'code',
            'name',
            'location_type',
            'city',
            'state',
            'country',
            'parent_id',
            'population',
            'area_sq_km',
            'elevation_m',
            'supported_modules',
            'has_geometry',
            'is_mock',
            'data_source',
            'created_at',
        )

    def get_data_source(self, obj):
        if obj.is_mock:
            return 'mock'
        if obj.dataset_source_id:
            return obj.dataset_source.source_organization
        return 'unassigned'

    def get_has_geometry(self, obj):
        return bool(obj.boundary or obj.centroid)
