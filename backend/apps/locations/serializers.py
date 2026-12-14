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
            'publication_date',
            'source_updated_date',
            'temporal_start',
            'temporal_end',
            'update_frequency',
            'last_synced_at',
            'geographic_coverage',
            'data_classification',
            'spatial_resolution',
            'licence',
            'is_mock',
            'notes',
            'created_at',
        )


class LocationSerializer(serializers.ModelSerializer):
    data_source = serializers.SerializerMethodField()
    dataset_date = serializers.SerializerMethodField()
    licence = serializers.SerializerMethodField()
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
            'dataset_date',
            'licence',
            'created_at',
        )

    def get_data_source(self, obj):
        if obj.is_mock:
            return 'mock'
        if obj.dataset_source_id:
            return obj.dataset_source.source_organization
        return 'unassigned'

    def get_dataset_date(self, obj):
        if obj.dataset_source_id and obj.dataset_source.dataset_date:
            return obj.dataset_source.dataset_date.isoformat()
        return None

    def get_licence(self, obj):
        if obj.dataset_source_id:
            return obj.dataset_source.licence
        return None

    def get_has_geometry(self, obj):
        annotated = getattr(obj, '_has_geom', None)
        if annotated is not None:
            return bool(annotated)
        return bool(obj.boundary or obj.centroid)
