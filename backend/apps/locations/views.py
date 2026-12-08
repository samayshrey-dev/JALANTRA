import json
import uuid
from django.conf import settings
from django.contrib.gis.geos import Polygon
from django.db.models import Q
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from jalnetra_backend.exceptions import api_error_response
from .models import Location
from .serializers import LocationSerializer

ALLOWED_TYPES = {'city', 'district', 'zone', 'ward', 'station'}


class LocationListView(APIView):
    """List locations filtered by city, type, parent_id, and search text."""

    def get(self, request):
        city = request.query_params.get('city', settings.JALNETRA_CONFIG['DEFAULT_STUDY_CITY'])
        loc_type = request.query_params.get('type')
        parent_id = request.query_params.get('parent_id')
        search = request.query_params.get('search', '').strip()
        module = request.query_params.get('module')
        include_mock = request.query_params.get('include_mock', '').lower() == 'true'

        qs = Location.objects.select_related('dataset_source').filter(city__iexact=city)
        if not include_mock and qs.filter(is_mock=False).exists():
            qs = qs.filter(is_mock=False)

        if loc_type and loc_type != 'all':
            if loc_type not in ALLOWED_TYPES:
                return api_error_response(
                    'validation_error',
                    'Invalid location type parameter.',
                    {'type': [f'Expected one of {sorted(ALLOWED_TYPES)}.']},
                )
            qs = qs.filter(location_type=loc_type)

        if parent_id:
            try:
                uuid.UUID(str(parent_id))
            except ValueError:
                return api_error_response(
                    'validation_error',
                    'Invalid parent_id UUID.',
                    {'parent_id': ['Must be a valid UUID.']},
                )
            qs = qs.filter(parent_id=parent_id)

        if search:
            qs = qs.filter(Q(name__icontains=search) | Q(code__icontains=search))

        if module:
            qs = qs.filter(supported_modules__contains=[module])

        locations = list(qs)
        any_mock = any(loc.is_mock for loc in locations)
        data = LocationSerializer(locations, many=True).data

        return Response(
            {
                'study_city': city,
                'reference_authority': settings.JALNETRA_CONFIG['DEFAULT_ADMIN_AUTHORITY'],
                'count': len(data),
                'results': data,
                'is_mock': any_mock,
                'data_source': 'mock' if any_mock else 'database',
            }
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
        loc_type = request.query_params.get('type')
        bbox_raw = request.query_params.get('bbox')
        include_mock = request.query_params.get('include_mock', '').lower() == 'true'

        qs = Location.objects.select_related('dataset_source').filter(city__iexact=city)
        if not include_mock and qs.filter(is_mock=False).exists():
            qs = qs.filter(is_mock=False)

        if loc_type and loc_type != 'all':
            if loc_type not in ALLOWED_TYPES:
                return api_error_response(
                    'validation_error',
                    'Invalid location type parameter.',
                    {'type': [f'Expected one of {sorted(ALLOWED_TYPES)}.']},
                )
            qs = qs.filter(location_type=loc_type)

        # Omit unverified empty geometries rather than fabricating coordinates
        qs = qs.filter(Q(boundary__isnull=False) | Q(centroid__isnull=False))

        if bbox_raw:
            try:
                parts = [float(x) for x in bbox_raw.split(',')]
                if len(parts) != 4:
                    raise ValueError('Must contain exactly 4 comma-separated floats.')
                min_lon, min_lat, max_lon, max_lat = parts
                if not (-180 <= min_lon < max_lon <= 180 and -90 <= min_lat < max_lat <= 90):
                    raise ValueError('Coordinates out of valid EPSG:4326 bbox bounds.')
                bbox_poly = Polygon.from_bbox((min_lon, min_lat, max_lon, max_lat))
                bbox_poly.srid = 4326
                qs = qs.filter(Q(boundary__intersects=bbox_poly) | Q(centroid__intersects=bbox_poly))
            except ValueError as exc:
                return api_error_response(
                    'validation_error',
                    'Invalid bbox query parameter.',
                    {'bbox': [str(exc)]},
                )

        features = []
        any_mock = False
        for loc in qs:
            geom = loc.boundary or loc.centroid
            if not geom:
                continue
            if loc.is_mock:
                any_mock = True
            features.append(
                {
                    'type': 'Feature',
                    'id': str(loc.id),
                    'geometry': json.loads(geom.geojson),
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
                'omitted_unverified_geometries_note': (
                    'Locations lacking verified boundary or centroid geometries are omitted cleanly rather than fabricated.'
                ),
                'is_mock': any_mock,
                'features': features,
            }
        )
