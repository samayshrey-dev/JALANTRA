import json
from django.conf import settings
from django.contrib.gis.geos import Polygon
from django.db.models import BooleanField, Case, Count, Q, Value, When
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from jalnetra_backend.exceptions import api_error_response
from jalnetra_backend.pagination import JalnetraPagination
from jalnetra_backend.validators import (
    ALLOWED_LOCATION_TYPES,
    ALLOWED_MODULES,
    validate_bbox_param,
    validate_bool_param,
    validate_enum_param,
    validate_uuid_param,
)
from .geo_utils import annotate_readonly_geojson
from .models import DatasetSource, Location
from .serializers import DatasetSourceSerializer, LocationSerializer


class DatasetSourceListView(APIView):
    """Expose the complete verified DatasetSource provenance registry with record counts."""

    def get(self, request):
        module = validate_enum_param(
            request.query_params.get('module'),
            ALLOWED_MODULES | {'geography'},
            field_name='module',
            allow_all=True,
        )
        include_mock = validate_bool_param(
            request.query_params.get('include_mock'), 'include_mock', default=False
        )

        qs = DatasetSource.objects.annotate(
            location_count=Count('locations', distinct=True),
            groundwater_count=Count('groundwater_records', distinct=True),
            environmental_count=Count('environmental_records', distinct=True),
            water_quality_count=Count('water_quality_records', distinct=True),
        )
        if not include_mock and qs.filter(is_mock=False).exists():
            qs = qs.filter(is_mock=False)
        if module and module != 'all':
            qs = qs.filter(module=module)

        rows = []
        for ds in qs:
            item = DatasetSourceSerializer(ds).data
            item['record_counts'] = {
                'locations': ds.location_count,
                'groundwater': ds.groundwater_count,
                'environmental': ds.environmental_count,
                'water_quality': ds.water_quality_count,
            }
            rows.append(item)

        any_mock = any(item.get('is_mock') for item in rows)
        return Response(
            {
                'count': len(rows),
                'include_mock': include_mock,
                'is_mock': any_mock,
                'results': rows,
            }
        )


class LocationListView(APIView):
    """List paginated locations filtered by city, type, parent_id, module, and search text."""

    pagination_class = JalnetraPagination

    def get(self, request):
        city = request.query_params.get('city', settings.JALNETRA_CONFIG['DEFAULT_STUDY_CITY'])
        loc_type = validate_enum_param(
            request.query_params.get('type'),
            ALLOWED_LOCATION_TYPES,
            field_name='type',
            allow_all=True,
        )
        parent_id = validate_uuid_param(request.query_params.get('parent_id'), 'parent_id')
        module = validate_enum_param(
            request.query_params.get('module'),
            ALLOWED_MODULES,
            field_name='module',
            allow_all=True,
        )
        include_mock = validate_bool_param(
            request.query_params.get('include_mock'), 'include_mock', default=False
        )
        search = request.query_params.get('search', '').strip()

        qs = (
            Location.objects.select_related('dataset_source')
            .filter(city__iexact=city)
            .defer('boundary', 'centroid')
            .annotate(
                _has_geom=Case(
                    When(Q(boundary__isnull=False) | Q(centroid__isnull=False), then=Value(True)),
                    default=Value(False),
                    output_field=BooleanField(),
                )
            )
        )
        if not include_mock and qs.filter(is_mock=False).exists():
            qs = qs.filter(is_mock=False)

        if loc_type and loc_type != 'all':
            qs = qs.filter(location_type=loc_type)
        if parent_id:
            qs = qs.filter(parent_id=parent_id)
        if search:
            qs = qs.filter(Q(name__icontains=search) | Q(code__icontains=search))
        if module and module != 'all':
            qs = qs.filter(supported_modules__contains=[module])

        paginator = self.pagination_class()
        page_locs = paginator.paginate_queryset(qs, request, view=self)
        any_mock = any(loc.is_mock for loc in page_locs)
        data = LocationSerializer(page_locs, many=True).data

        return paginator.get_paginated_envelope(
            data,
            extra_metadata={
                'study_city': city,
                'reference_authority': settings.JALNETRA_CONFIG['DEFAULT_ADMIN_AUTHORITY'],
                'is_mock': any_mock,
                'data_source': 'mock' if any_mock else 'database',
            },
        )


class LocationDetailView(APIView):
    """Retrieve metadata for a single location by UUID."""

    def get(self, request, pk):
        try:
            loc = Location.objects.select_related('dataset_source').get(pk=pk)
        except (Location.DoesNotExist, ValueError):
            return api_error_response(
                'not_found',
                'Location not found.',
                http_status=status.HTTP_404_NOT_FOUND,
            )

        return Response(LocationSerializer(loc).data)


class LocationGeoJSONView(APIView):
    """Return verified location geometries as EPSG:4326 RFC 7946 GeoJSON FeatureCollection."""

    def get(self, request):
        city = request.query_params.get('city', settings.JALNETRA_CONFIG['DEFAULT_STUDY_CITY'])
        loc_type = validate_enum_param(
            request.query_params.get('type'),
            ALLOWED_LOCATION_TYPES,
            field_name='type',
            allow_all=True,
        )
        bbox_coords = validate_bbox_param(request.query_params.get('bbox'))
        include_mock = validate_bool_param(
            request.query_params.get('include_mock'), 'include_mock', default=False
        )
        simplify = validate_bool_param(
            request.query_params.get('simplify'), 'simplify', default=True
        )

        qs = Location.objects.select_related('dataset_source').filter(city__iexact=city)
        if not include_mock and qs.filter(is_mock=False).exists():
            qs = qs.filter(is_mock=False)

        if loc_type and loc_type != 'all':
            qs = qs.filter(location_type=loc_type)

        # Omit unverified empty geometries rather than fabricating coordinates
        qs = qs.filter(Q(boundary__isnull=False) | Q(centroid__isnull=False))

        if bbox_coords:
            bbox_poly = Polygon.from_bbox(bbox_coords)
            bbox_poly.srid = 4326
            qs = qs.filter(Q(boundary__intersects=bbox_poly) | Q(centroid__intersects=bbox_poly))

        qs = annotate_readonly_geojson(qs.defer('boundary', 'centroid'), simplify=simplify)

        features = []
        any_mock = False
        for loc in qs:
            if not loc.geojson_str:
                continue
            if loc.is_mock:
                any_mock = True
            features.append(
                {
                    'type': 'Feature',
                    'id': str(loc.id),
                    'geometry': json.loads(loc.geojson_str),
                    'properties': {
                        'id': str(loc.id),
                        'code': loc.code,
                        'name': loc.name,
                        'location_type': loc.location_type,
                        'city': loc.city,
                        'area_sq_km': float(loc.area_sq_km) if loc.area_sq_km is not None else None,
                        'elevation_m': float(loc.elevation_m) if loc.elevation_m is not None else None,
                        'dataset_source': loc.dataset_source.source_organization if loc.dataset_source_id else None,
                        'dataset_date': str(loc.dataset_source.dataset_date) if loc.dataset_source_id else None,
                        'licence': loc.dataset_source.licence if loc.dataset_source_id else None,
                        'is_mock': loc.is_mock,
                    },
                }
            )

        return Response(
            {
                'type': 'FeatureCollection',
                'crs': settings.JALNETRA_CONFIG['DEFAULT_GEOJSON_CRS'],
                'study_city': city,
                'simplified_topology': simplify,
                'omitted_unverified_geometries_note': (
                    'Locations lacking verified boundary or centroid geometries are omitted cleanly rather than fabricated.'
                ),
                'is_mock': any_mock,
                'features': features,
            }
        )
