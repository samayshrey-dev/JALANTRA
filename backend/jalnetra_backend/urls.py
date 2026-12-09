import logging
from django.conf import settings
from django.contrib import admin
from django.contrib.gis.gdal import libgdal
from django.db import connection
from django.db.migrations.executor import MigrationExecutor
from django.urls import include, path
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

logger = logging.getLogger('jalnetra.health')


def _get_gdal_version():
    try:
        gdal_ver = libgdal.gdal_version()
        if isinstance(gdal_ver, bytes):
            gdal_ver = gdal_ver.decode('utf-8', errors='replace')
        return str(gdal_ver)
    except Exception:
        return ''


class HealthCheckView(APIView):
    """Lightweight liveness probe verifying PostGIS, GDAL, and study-area config."""

    permission_classes = [AllowAny]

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
            logger.error('Health check database failure: %s', exc)
            return Response(
                {
                    'status': 'degraded',
                    'database': 'error',
                    'db_connected': False,
                    'detail': 'Database or PostGIS connection unavailable.',
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        gdal_ver = _get_gdal_version()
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
                'gdal_version': gdal_ver,
            }
        )


class ReadinessCheckView(APIView):
    """Readiness probe verifying PostGIS, GDAL, and zero pending Django migrations."""

    permission_classes = [AllowAny]

    def get(self, request):
        checks = {
            'database': False,
            'postgis': False,
            'gdal': False,
            'migrations_applied': False,
        }
        try:
            with connection.cursor() as cursor:
                cursor.execute('SELECT 1;')
                checks['database'] = True
                cursor.execute('SELECT PostGIS_Version();')
                row = cursor.fetchone()
                checks['postgis'] = bool(row and row[0])
            executor = MigrationExecutor(connection)
            plan = executor.migration_plan(executor.loader.graph.leaf_nodes())
            checks['migrations_applied'] = len(plan) == 0
        except Exception as exc:
            logger.error('Readiness probe failed during DB check: %s', exc)
            return Response(
                {
                    'status': 'not_ready',
                    'checks': checks,
                    'detail': 'Database readiness checks failed.',
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        checks['gdal'] = bool(_get_gdal_version())
        all_ready = all(checks.values())
        return Response(
            {
                'status': 'ready' if all_ready else 'not_ready',
                'study_city': settings.JALNETRA_CONFIG['DEFAULT_STUDY_CITY'],
                'checks': checks,
            },
            status=status.HTTP_200_OK if all_ready else status.HTTP_503_SERVICE_UNAVAILABLE,
        )


urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/v1/health/', HealthCheckView.as_view(), name='api-health'),
    path('api/v1/ready/', ReadinessCheckView.as_view(), name='api-ready'),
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
