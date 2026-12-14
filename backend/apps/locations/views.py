import json
from django.conf import settings
from django.contrib.gis.geos import Polygon
from django.db.models import BooleanField, Case, Count, Max, Min, Q, Value, When
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.analytics.models import EnvironmentalData
from apps.contamination.models import WaterQualityData
from apps.groundwater.models import GroundwaterData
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
from .profiles import build_location_profile
from .serializers import DatasetSourceSerializer, LocationSerializer


class DatasetSourceListView(APIView):
    """Expose the verified DatasetSource registry with temporal metadata & parameter completeness."""

    def get(self, request):
        module = validate_enum_param(
            request.query_params.get('module'),
            ALLOWED_MODULES | {'geography'},
            field_name='module',
            allow_all=True,
        )
        classification = validate_enum_param(
            request.query_params.get('classification'),
            {'real', 'derived', 'mock'},
            field_name='classification',
            allow_all=True,
        )
        include_mock = validate_bool_param(
            request.query_params.get('include_mock'), 'include_mock', default=False
        )
        search = request.query_params.get('search', '').strip()
        licence_q = request.query_params.get('licence', '').strip()

        qs = DatasetSource.objects.annotate(
            location_count=Count('locations', distinct=True),
            groundwater_count=Count('groundwater_records', distinct=True),
            environmental_count=Count('environmental_records', distinct=True),
            water_quality_count=Count('water_quality_records', distinct=True),
        )
        if not include_mock and classification != 'mock' and qs.filter(is_mock=False).exists():
            qs = qs.filter(is_mock=False)
        if module and module != 'all':
            qs = qs.filter(module=module)
        if classification and classification != 'all':
            if classification == 'mock':
                qs = qs.filter(Q(data_classification='mock') | Q(is_mock=True))
            else:
                qs = qs.filter(data_classification=classification, is_mock=False)
        if licence_q:
            qs = qs.filter(licence__icontains=licence_q)
        if search:
            qs = qs.filter(
                Q(name__icontains=search)
                | Q(source_organization__icontains=search)
                | Q(geographic_coverage__icontains=search)
                | Q(licence__icontains=search)
                | Q(notes__icontains=search)
            )

        ds_list = list(qs)
        ds_ids = [ds.id for ds in ds_list]

        gw_bounds = {
            row['dataset_source_id']: row
            for row in GroundwaterData.objects.filter(dataset_source_id__in=ds_ids)
            .values('dataset_source_id')
            .annotate(
                min_dt=Min('recorded_at'),
                max_dt=Max('recorded_at'),
                total=Count('id'),
                depth_nn=Count('id', filter=Q(water_table_depth_m__isnull=False)),
                extraction_nn=Count('id', filter=Q(extraction_rate_mld__isnull=False)),
                recharge_nn=Count('id', filter=Q(recharge_estimate_mm__isnull=False)),
            )
        }
        env_bounds = {
            row['dataset_source_id']: row
            for row in EnvironmentalData.objects.filter(dataset_source_id__in=ds_ids)
            .values('dataset_source_id')
            .annotate(
                min_dt=Min('recorded_at'),
                max_dt=Max('recorded_at'),
                total=Count('id'),
                rain_nn=Count('id', filter=Q(rainfall_mm__isnull=False)),
                drain_nn=Count('id', filter=Q(drainage_capacity_index__isnull=False)),
                supply_nn=Count('id', filter=Q(water_supply_mld__isnull=False)),
                slope_nn=Count('id', filter=Q(slope_deg__isnull=False)),
            )
        }
        wq_bounds = {
            row['dataset_source_id']: row
            for row in WaterQualityData.objects.filter(dataset_source_id__in=ds_ids)
            .values('dataset_source_id')
            .annotate(
                min_dt=Min('sampled_at'),
                max_dt=Max('sampled_at'),
                total=Count('id'),
                ph_nn=Count('id', filter=Q(ph__isnull=False)),
                tds_nn=Count('id', filter=Q(tds_mg_l__isnull=False)),
                turbidity_nn=Count('id', filter=Q(turbidity_ntu__isnull=False)),
                do_nn=Count('id', filter=Q(dissolved_oxygen_mg_l__isnull=False)),
                nitrate_nn=Count('id', filter=Q(nitrate_mg_l__isnull=False)),
                fc_nn=Count('id', filter=Q(fecal_coliform_cfu__isnull=False)),
            )
        }

        def _pct(nn, total):
            return round((nn / total) * 100.0, 1) if total else 0.0

        rows = []
        for ds in ds_list:
            item = DatasetSourceSerializer(ds).data
            item['record_counts'] = {
                'locations': ds.location_count,
                'groundwater': ds.groundwater_count,
                'environmental': ds.environmental_count,
                'water_quality': ds.water_quality_count,
            }

            min_dates = []
            max_dates = []
            completeness = {}

            gw_b = gw_bounds.get(ds.id)
            if gw_b and gw_b['total']:
                if gw_b['min_dt']:
                    min_dates.append(gw_b['min_dt'].date())
                if gw_b['max_dt']:
                    max_dates.append(gw_b['max_dt'].date())
                completeness['water_table_depth_m'] = _pct(gw_b['depth_nn'], gw_b['total'])
                completeness['extraction_rate_mld'] = _pct(gw_b['extraction_nn'], gw_b['total'])
                completeness['recharge_estimate_mm'] = _pct(gw_b['recharge_nn'], gw_b['total'])

            env_b = env_bounds.get(ds.id)
            if env_b and env_b['total']:
                if env_b['min_dt']:
                    min_dates.append(env_b['min_dt'].date())
                if env_b['max_dt']:
                    max_dates.append(env_b['max_dt'].date())
                if env_b['rain_nn']:
                    completeness['rainfall_mm'] = _pct(env_b['rain_nn'], env_b['total'])
                if env_b['drain_nn']:
                    completeness['drainage_capacity_index'] = _pct(env_b['drain_nn'], env_b['total'])
                if env_b['supply_nn']:
                    completeness['water_supply_mld'] = _pct(env_b['supply_nn'], env_b['total'])
                if env_b['slope_nn']:
                    completeness['slope_deg'] = _pct(env_b['slope_nn'], env_b['total'])

            wq_b = wq_bounds.get(ds.id)
            if wq_b and wq_b['total']:
                if wq_b['min_dt']:
                    min_dates.append(wq_b['min_dt'].date())
                if wq_b['max_dt']:
                    max_dates.append(wq_b['max_dt'].date())
                completeness['ph'] = _pct(wq_b['ph_nn'], wq_b['total'])
                completeness['tds_mg_l'] = _pct(wq_b['tds_nn'], wq_b['total'])
                completeness['nitrate_mg_l'] = _pct(wq_b['nitrate_nn'], wq_b['total'])
                completeness['fecal_coliform_cfu'] = _pct(wq_b['fc_nn'], wq_b['total'])
                completeness['dissolved_oxygen_mg_l'] = _pct(wq_b['do_nn'], wq_b['total'])
                completeness['turbidity_ntu'] = _pct(wq_b['turbidity_nn'], wq_b['total'])

            obs_min = min(min_dates).isoformat() if min_dates else (str(ds.temporal_start) if ds.temporal_start else None)
            obs_max = max(max_dates).isoformat() if max_dates else (str(ds.temporal_end) if ds.temporal_end else None)
            if not item.get('temporal_start') and obs_min:
                item['temporal_start'] = obs_min
            if not item.get('temporal_end') and obs_max:
                item['temporal_end'] = obs_max

            total_records = (
                ds.location_count
                + ds.groundwater_count
                + ds.environmental_count
                + ds.water_quality_count
            )
            effective_classification = (
                'mock' if ds.is_mock else (ds.data_classification or 'real')
            )
            item['data_classification'] = effective_classification
            item['geographic_coverage'] = (
                ds.geographic_coverage
                or f'Chennai ({ds.spatial_resolution} resolution)'
            )
            item['total_record_count'] = total_records
            item['observation_date_range'] = {
                'start': item.get('temporal_start') or obs_min,
                'end': item.get('temporal_end') or obs_max,
            }
            item['observed_range'] = {
                'min_date': obs_min,
                'max_date': obs_max,
            }
            item['publication_date'] = (
                ds.publication_date.isoformat() if ds.publication_date else None
            )
            item['source_updated_date'] = (
                ds.source_updated_date.isoformat()
                if ds.source_updated_date
                else str(ds.dataset_date)
            )
            item['ingested_at'] = item.get('created_at')
            item['freshness_note'] = (
                'Pipeline ingestion timestamp (`ingested_at`) reflects database import time only, not source measurement freshness.'
            )
            item['parameter_completeness'] = completeness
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


class LocationProfileView(APIView):
    """Ward, zone, or station PostGIS terrain, drainage, flood susceptibility, and monitoring profile."""

    def get(self, request, pk):
        loc_id = validate_uuid_param(pk, 'location_id')
        include_mock = validate_bool_param(
            request.query_params.get('include_mock'), 'include_mock', default=False
        )
        try:
            loc = Location.objects.select_related('parent', 'dataset_source').get(pk=loc_id)
        except Location.DoesNotExist:
            return api_error_response(
                'not_found',
                'Target location not found.',
                http_status=status.HTTP_404_NOT_FOUND,
            )

        if loc.is_mock and not include_mock and Location.objects.filter(city__iexact=loc.city, is_mock=False).exists():
            return api_error_response(
                'not_found',
                'Mock location hidden unless include_mock=true.',
                http_status=status.HTTP_404_NOT_FOUND,
            )

        return Response(build_location_profile(loc, include_mock=include_mock))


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
