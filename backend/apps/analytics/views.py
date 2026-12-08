import csv
import io
import json
from collections import OrderedDict
from django.conf import settings
from django.db.models import Q
from django.http import HttpResponse
from django.utils import timezone
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.alerts.models import Alert
from apps.alerts.serializers import AlertSerializer
from apps.contamination.models import WaterQualityData
from apps.groundwater.models import GroundwaterData
from apps.locations.models import DatasetSource, Location
from apps.ml_engine.models import Prediction
from apps.ml_engine.serializers import PredictionSerializer
from jalnetra_backend.exceptions import api_error_response
from jalnetra_backend.risk_bands import get_risk_band_scale_metadata
from .models import EnvironmentalData

ALLOWED_MAP_MODULES = {'groundwater', 'scarcity', 'flooding', 'contamination', 'all'}


class DashboardAnalyticsView(APIView):
    """Unified synthesis endpoint backing DashboardPage and REST overview clients."""

    def get(self, request):
        city = request.query_params.get('city', settings.JALNETRA_CONFIG['DEFAULT_STUDY_CITY'])
        locations_qs = Location.objects.filter(city__iexact=city)
        alerts_qs = Alert.objects.select_related('location').filter(location__city__iexact=city)
        preds_qs = Prediction.objects.select_related('location', 'model_version').filter(
            location__city__iexact=city
        )

        gw_records = list(
            GroundwaterData.objects.filter(location__city__iexact=city).order_by('recorded_at')
        )
        env_records = list(
            EnvironmentalData.objects.filter(location__city__iexact=city).order_by('recorded_at')
        )
        wq_records = list(
            WaterQualityData.objects.filter(location__city__iexact=city).order_by('-sampled_at')
        )

        # Latest prediction per module for module cards
        latest_preds = {}
        for module in ('groundwater', 'scarcity', 'flooding', 'contamination'):
            latest_preds[module] = preds_qs.filter(module=module).first()

        gw_metric = (
            f'{float(gw_records[-1].water_table_depth_m):.1f} m bgl' if gw_records else 'N/A'
        )
        sc_gap = (
            round(max(0.0, float(env_records[-1].water_demand_mld or 0) - float(env_records[-1].water_supply_mld or 0)), 1)
            if env_records and env_records[-1].water_demand_mld is not None
            else 0.0
        )
        wq_tds = f'{float(wq_records[0].tds_mg_l):.0f} mg/L TDS' if wq_records else 'N/A'
        fl_pred = latest_preds.get('flooding')
        fl_metric = f'{float(fl_pred.risk_score):.2f} index' if fl_pred else 'N/A'

        module_statuses = {
            'groundwater': {
                'title': 'Groundwater Depletion',
                'metric': gw_metric,
                'risk_score': float(latest_preds['groundwater'].risk_score) if latest_preds.get('groundwater') else 0.0,
                'risk_level': latest_preds['groundwater'].risk_level if latest_preds.get('groundwater') else 'low',
                'spatial_resolution': latest_preds['groundwater'].analysis_resolution if latest_preds.get('groundwater') else 'station',
            },
            'scarcity': {
                'title': 'Water Scarcity',
                'metric': f'{sc_gap:g} MLD gap',
                'risk_score': float(latest_preds['scarcity'].risk_score) if latest_preds.get('scarcity') else 0.0,
                'risk_level': latest_preds['scarcity'].risk_level if latest_preds.get('scarcity') else 'low',
                'spatial_resolution': latest_preds['scarcity'].analysis_resolution if latest_preds.get('scarcity') else 'zone',
            },
            'flooding': {
                'title': 'Flood Susceptibility',
                'metric': fl_metric,
                'risk_score': float(fl_pred.risk_score) if fl_pred else 0.0,
                'risk_level': fl_pred.risk_level if fl_pred else 'low',
                'spatial_resolution': fl_pred.analysis_resolution if fl_pred else 'zone',
            },
            'contamination': {
                'title': 'Water Contamination',
                'metric': wq_tds,
                'risk_score': float(latest_preds['contamination'].risk_score) if latest_preds.get('contamination') else 0.0,
                'risk_level': latest_preds['contamination'].risk_level if latest_preds.get('contamination') else 'low',
                'spatial_resolution': latest_preds['contamination'].analysis_resolution if latest_preds.get('contamination') else 'station',
            },
        }

        gw_buckets = OrderedDict()
        for rec in gw_records:
            m = rec.recorded_at.strftime('%b')
            gw_buckets[m] = {'month': m, 'depth_m_bgl': round(float(rec.water_table_depth_m), 2)}

        sc_buckets = OrderedDict()
        for rec in env_records:
            if rec.water_supply_mld is None or rec.water_demand_mld is None:
                continue
            m = rec.recorded_at.strftime('%b')
            supply = float(rec.water_supply_mld)
            demand = float(rec.water_demand_mld)
            sc_buckets[m] = {
                'period': m,
                'supply_mld': round(supply, 2),
                'demand_mld': round(demand, 2),
                'gap_mld': round(max(0.0, demand - supply), 2),
            }

        counts = {'low': 0, 'moderate': 0, 'high': 0, 'critical': 0}
        for pred in preds_qs[:50]:
            counts[pred.risk_level] = counts.get(pred.risk_level, 0) + 1

        recent_alerts = list(alerts_qs[:3])
        recent_predictions = list(preds_qs[:4])
        any_mock = locations_qs.filter(is_mock=True).exists() or preds_qs.filter(is_mock=True).exists()
        source = DatasetSource.objects.first()

        return Response(
            {
                'study_city': city,
                'study_region': settings.JALNETRA_CONFIG['DEFAULT_STUDY_REGION'],
                'reference_authority': settings.JALNETRA_CONFIG['DEFAULT_ADMIN_AUTHORITY'],
                'is_mock': any_mock,
                'data_source': 'mock' if any_mock else 'database',
                'provenance': {
                    'source': source.source_organization if source else 'JALNETRA PostGIS',
                    'date': str(source.dataset_date) if source else '',
                    'licence': source.licence if source else '',
                },
                'risk_band_scale': get_risk_band_scale_metadata(),
                'summary': {
                    'locations_monitored': locations_qs.count(),
                    'active_alerts': alerts_qs.filter(status='active').count(),
                    'module_coverage': {
                        k: {'resolution': v['spatial_resolution'], 'latest_risk_level': v['risk_level']}
                        for k, v in module_statuses.items()
                    },
                    'module_statuses': module_statuses,
                },
                'groundwater_trend': list(gw_buckets.values()),
                'supply_demand_trend': list(sc_buckets.values()),
                'risk_distribution': [
                    {'band': 'Low (0.00–0.29)', 'count': counts['low'], 'key': 'low'},
                    {'band': 'Moderate (0.30–0.49)', 'count': counts['moderate'], 'key': 'moderate'},
                    {'band': 'High (0.50–0.74)', 'count': counts['high'], 'key': 'high'},
                    {'band': 'Critical (0.75–1.00)', 'count': counts['critical'], 'key': 'critical'},
                ],
                'recent_alerts': AlertSerializer(recent_alerts, many=True).data,
                'recent_predictions': PredictionSerializer(recent_predictions, many=True).data,
            }
        )


class RiskMapGeoJSONView(APIView):
    """Unified GeoJSON overlay joining verified geometries with latest module risk scores."""

    def get(self, request):
        city = request.query_params.get('city', settings.JALNETRA_CONFIG['DEFAULT_STUDY_CITY'])
        module = request.query_params.get('module', 'all')
        location_type = request.query_params.get('location_type')

        if module not in ALLOWED_MAP_MODULES:
            return api_error_response(
                'validation_error',
                'Invalid module filter for risk-map.',
                {'module': [f'Must be one of {sorted(ALLOWED_MAP_MODULES)}.']},
            )

        qs = Location.objects.filter(city__iexact=city).filter(
            Q(boundary__isnull=False) | Q(centroid__isnull=False)
        )
        if location_type and location_type != 'all':
            qs = qs.filter(location_type=location_type)

        features = []
        for loc in qs:
            geom = loc.boundary or loc.centroid
            if not geom:
                continue
            pred_qs = Prediction.objects.filter(location=loc)
            if module != 'all':
                pred_qs = pred_qs.filter(module=module)
            latest_pred = pred_qs.first()
            features.append(
                {
                    'type': 'Feature',
                    'id': str(loc.id),
                    'geometry': json.loads(geom.geojson),
                    'properties': {
                        'location_id': str(loc.id),
                        'code': loc.code,
                        'name': loc.name,
                        'location_type': loc.location_type,
                        'module': latest_pred.module if latest_pred else module,
                        'analysis_resolution': (
                            latest_pred.analysis_resolution if latest_pred else loc.location_type
                        ),
                        'risk_score': float(latest_pred.risk_score) if latest_pred else None,
                        'risk_level': latest_pred.risk_level if latest_pred else None,
                        'confidence_score': (
                            float(latest_pred.confidence_score)
                            if (latest_pred and latest_pred.confidence_score is not None)
                            else None
                        ),
                        'is_mock': loc.is_mock or (latest_pred.is_mock if latest_pred else False),
                    },
                }
            )

        return Response(
            {
                'type': 'FeatureCollection',
                'crs': settings.JALNETRA_CONFIG['DEFAULT_GEOJSON_CRS'],
                'study_city': city,
                'module': module,
                'features': features,
            }
        )


def _baseline_for_prediction(pred):
    loc = pred.location
    if pred.module == 'groundwater':
        gw = GroundwaterData.objects.filter(location=loc).order_by('-recorded_at').first()
        return f'{float(gw.water_table_depth_m):.1f} m bgl' if gw else 'N/A'
    if pred.module == 'scarcity':
        env = EnvironmentalData.objects.filter(
            location=loc, water_supply_mld__isnull=False, water_demand_mld__isnull=False
        ).order_by('-recorded_at').first()
        if env:
            gap = max(0.0, float(env.water_demand_mld) - float(env.water_supply_mld))
            return f'{gap:g} MLD gap'
        return 'N/A'
    if pred.module == 'flooding':
        env = EnvironmentalData.objects.filter(
            location=loc, drainage_capacity_index__isnull=False
        ).order_by('-recorded_at').first()
        return f'drainage {float(env.drainage_capacity_index):.2f}' if env else 'N/A'
    wq = WaterQualityData.objects.filter(location=loc).order_by('-sampled_at').first()
    return f'{float(wq.tds_mg_l):.0f} mg/L TDS' if wq else 'N/A'


class AnalyticsTrendsView(APIView):
    """Historical baseline vs. predicted ledger for Recharts & ReportsPage."""

    def get(self, request):
        city = request.query_params.get('city', settings.JALNETRA_CONFIG['DEFAULT_STUDY_CITY'])
        module = request.query_params.get('module')
        date_from = request.query_params.get('from')
        date_to = request.query_params.get('to')

        preds_qs = Prediction.objects.select_related('location', 'model_version').filter(
            location__city__iexact=city
        )
        if module and module != 'all':
            preds_qs = preds_qs.filter(module=module)
        if date_from:
            preds_qs = preds_qs.filter(created_at__date__gte=date_from)
        if date_to:
            preds_qs = preds_qs.filter(created_at__date__lte=date_to)

        preds = list(preds_qs[:50])
        rows = []
        for p in preds:
            item = PredictionSerializer(p).data
            item['historical_baseline'] = _baseline_for_prediction(p)
            rows.append(item)

        source = DatasetSource.objects.first()
        any_mock = any(r['is_mock'] for r in rows) or (source.is_mock if source else False)
        return Response(
            {
                'study_city': city,
                'generated_at': timezone.now().isoformat(),
                'is_mock': any_mock,
                'data_source': 'mock' if any_mock else 'database',
                'provenance': {
                    'source': source.source_organization if source else 'JALNETRA PostGIS',
                    'date': str(source.dataset_date) if source else '',
                    'licence': source.licence if source else '',
                },
                'historical_vs_predicted': rows,
            }
        )


class ReportsExportView(APIView):
    """Export provenance-tagged historical vs. prediction ledger in CSV or JSON."""

    def get(self, request):
        fmt = request.query_params.get('format', 'json').lower()
        if fmt not in ('json', 'csv'):
            return api_error_response(
                'validation_error',
                'Invalid export format.',
                {'format': ['Supported values: json, csv.']},
            )

        city = request.query_params.get('city', settings.JALNETRA_CONFIG['DEFAULT_STUDY_CITY'])
        module = request.query_params.get('module')
        preds_qs = Prediction.objects.select_related('location', 'model_version').filter(
            location__city__iexact=city
        )
        if module and module != 'all':
            preds_qs = preds_qs.filter(module=module)

        rows = []
        for p in preds_qs[:200]:
            item = PredictionSerializer(p).data
            item['historical_baseline'] = _baseline_for_prediction(p)
            rows.append(item)

        source = DatasetSource.objects.first()
        provenance = {
            'source': source.source_organization if source else 'JALNETRA PostGIS',
            'date': str(source.dataset_date) if source else '',
            'licence': source.licence if source else '',
        }

        if fmt == 'csv':
            buffer = io.StringIO()
            writer = csv.writer(buffer)
            writer.writerow(
                [
                    'ID',
                    'City',
                    'Module',
                    'Location',
                    'Resolution',
                    'Historical Baseline',
                    'Predicted Value',
                    'Unit',
                    'Risk Score',
                    'Risk Level',
                    'Confidence Score',
                    'Model Version',
                    'Is Mock',
                    'Provenance Source',
                    'Created At',
                ]
            )
            for r in rows:
                writer.writerow(
                    [
                        r['id'],
                        r['city'],
                        r['module'],
                        r['location_name'],
                        r['analysis_resolution'],
                        r['historical_baseline'],
                        r['predicted_value'],
                        r['unit'],
                        r['risk_score'],
                        r['risk_level'],
                        'null' if r['confidence_score'] is None else r['confidence_score'],
                        r['model_version'],
                        r['is_mock'],
                        provenance['source'],
                        r['created_at'],
                    ]
                )
            response = HttpResponse(buffer.getvalue(), content_type='text/csv; charset=utf-8')
            response['Content-Disposition'] = (
                f'attachment; filename="jalnetra-{city.lower()}-report.csv"'
            )
            return response

        return Response(
            {
                'study_city': city,
                'exported_at': timezone.now().isoformat(),
                'is_mock': any(r['is_mock'] for r in rows),
                'provenance': provenance,
                'records': rows,
            }
        )
