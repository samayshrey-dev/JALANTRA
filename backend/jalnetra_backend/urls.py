from django.conf import settings
from django.contrib import admin
from django.contrib.gis.gdal import libgdal
from django.db import connection
from django.urls import include, path
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView


class HealthCheckView(APIView):
    """Inspect live PostgreSQL, PostGIS, GDAL, and study-area runtime health."""

    def get(self, request):
        postgis_version = None
        db_ok = False
        try:
            with connection.cursor() as cursor:
                cursor.execute('SELECT PostGIS_Version();')
                row = cursor.fetchone()
                postgis_version = row[0] if row else None
                db_ok = True
        except Exception as exc:
            return Response(
                {
                    'status': 'degraded',
                    'database': 'error',
                    'detail': str(exc),
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        gdal_ver = libgdal.gdal_version()
        if isinstance(gdal_ver, bytes):
            gdal_ver = gdal_ver.decode('utf-8', errors='replace')

        return Response(
            {
                'status': 'ok',
                'study_city': settings.JALNETRA_CONFIG['DEFAULT_STUDY_CITY'],
                'geojson_crs': settings.JALNETRA_CONFIG['DEFAULT_GEOJSON_CRS'],
                'allow_mock_ml': settings.JALNETRA_CONFIG['ALLOW_MOCK_ML'],
                'database': 'postgis',
                'db_connected': db_ok,
                'postgis_version': postgis_version,
                'gdal_available': bool(gdal_ver),
                'gdal_version': str(gdal_ver),
            }
        )


urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/v1/health/', HealthCheckView.as_view(), name='api-health'),
    path('api/v1/auth/', include('apps.users.urls')),
    path('api/v1/locations/', include('apps.locations.urls')),
    path('api/v1/groundwater/', include('apps.groundwater.urls')),
    path('api/v1/scarcity/', include('apps.scarcity.urls')),
    path('api/v1/flooding/', include('apps.flooding.urls')),
    path('api/v1/contamination/', include('apps.contamination.urls')),
    path('api/v1/alerts/', include('apps.alerts.urls')),
    path('api/v1/analytics/', include('apps.analytics.urls')),
    path('api/v1/', include('apps.ml_engine.urls')),
]
