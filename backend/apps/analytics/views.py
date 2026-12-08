import csv
import io
import json
from collections import OrderedDict
from pathlib import Path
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
from jalnetra_backend.risk_bands import classify_risk_score, get_risk_band_scale_metadata
from .models import EnvironmentalData

ALLOWED_MAP_MODULES = {'groundwater', 'scarcity', 'flooding', 'contamination', 'hotspots', 'rivers', 'all'}


class DashboardAnalyticsView(APIView):
    """Unified synthesis endpoint isolating verified Chennai datasets from mock placeholders."""

    def get(self, request):
        city = request.query_params.get('city', settings.JALNETRA_CONFIG['DEFAULT_STUDY_CITY'])
        include_mock = request.query_params.get('include_mock', '').lower() == 'true'

        locations_qs = Location.objects.filter(city__iexact=city)
        has_real = locations_qs.filter(is_mock=False).exists()
        if not include_mock and has_real:
            locations_qs = locations_qs.filter(is_mock=False)

        alerts_qs = Alert.objects.select_related('location').filter(location__city__iexact=city)
        preds_qs = Prediction.objects.select_related('location', 'model_version').filter(
            location__city__iexact=city
        )

        gw_qs = GroundwaterData.objects.select_related('location').filter(location__city__iexact=city)
        if not include_mock and gw_qs.filter(is_mock=False).exists():
            gw_qs = gw_qs.filter(is_mock=False)
        gw_records = list(gw_qs.order_by('recorded_at'))

        env_qs = EnvironmentalData.objects.select_related('location').filter(location__city__iexact=city)
        if not include_mock and env_qs.filter(is_mock=False).exists():
            env_qs = env_qs.filter(is_mock=False)
        sc_records = list(
            env_qs.filter(water_supply_mld__isnull=False, water_demand_mld__isnull=False).order_by('recorded_at')
        )
        fl_records = list(env_qs.filter(drainage_capacity_index__isnull=False).order_by('-recorded_at'))

        wq_qs = WaterQualityData.objects.select_related('location').filter(location__city__iexact=city)
        if not include_mock and wq_qs.filter(is_mock=False).exists():
            wq_qs = wq_qs.filter(is_mock=False)
        wq_records = list(wq_qs.order_by('-sampled_at')[:50])

        latest_preds = {}
        for module in ('groundwater', 'scarcity', 'flooding', 'contamination'):
            latest_preds[module] = preds_qs.filter(module=module).first()

        gw_latest = gw_records[-1] if gw_records else None
        gw_score = (
            round(min(1.0, max(0.05, float(gw_latest.water_table_depth_m) / 18.0)), 2)
            if gw_latest
            else 0.0
        )
        gw_metric = f'{float(gw_latest.water_table_depth_m):.2f} m bgl' if gw_latest else 'N/A'

        sc_latest = sc_records[-1] if sc_records else None
        if sc_latest:
            sup = float(sc_latest.water_supply_mld)
            dem = float(sc_latest.water_demand_mld)
            sc_gap = round(max(0.0, dem - sup), 1)
            sc_score = round(min(1.0, max(0.05, (sc_gap / dem) * 2.2)) if dem > 0 else 0.05, 2)
            sc_metric = f'{sup:g} vs {dem:g} MLD'
        else:
            sc_score = 0.0
            sc_metric = 'N/A'

        fl_sample = fl_records[0] if fl_records else None
        if fl_sample:
            drain = float(fl_sample.drainage_capacity_index)
            elev = float(fl_sample.location.elevation_m) if fl_sample.location.elevation_m is not None else 7.5
            fl_score = round(min(1.0, max(0.05, 0.55 * (1.0 - drain) + 0.45 * max(0.0, (15.0 - elev) / 15.0))), 2)
            fl_metric = f'{len(fl_records)} wards/zones'
        else:
            fl_score = 0.0
            fl_metric = 'N/A'

        wq_tds_sample = next((w for w in wq_records if w.tds_mg_l is not None), None)
        if wq_tds_sample:
            tds_val = float(wq_tds_sample.tds_mg_l)
            wq_score = round(min(1.0, max(0.08, (tds_val / 2000.0) * 0.65)), 2)
            wq_metric = f'{tds_val:.0f} mg/L TDS'
        else:
            wq_score = 0.0
            wq_metric = 'N/A'

        module_statuses = {
            'groundwater': {
                'title': 'Groundwater Depletion',
                'metric': gw_metric,
                'risk_score': gw_score,
                'risk_level': classify_risk_score(gw_score),
                'spatial_resolution': gw_latest.spatial_resolution if gw_latest else 'station',
            },
            'scarcity': {
                'title': 'Water Scarcity',
                'metric': sc_metric,
                'risk_score': sc_score,
                'risk_level': classify_risk_score(sc_score),
                'spatial_resolution': sc_latest.spatial_resolution if sc_latest else 'city',
            },
            'flooding': {
                'title': 'Flood Susceptibility',
                'metric': fl_metric,
                'risk_score': fl_score,
                'risk_level': classify_risk_score(fl_score),
                'spatial_resolution': 'ward' if has_real else 'zone',
            },
            'contamination': {
                'title': 'Water Contamination',
                'metric': wq_metric,
                'risk_score': wq_score,
                'risk_level': classify_risk_score(wq_score),
                'spatial_resolution': 'station',
            },
        }

        gw_buckets = OrderedDict()
        for rec in gw_records[-24:]:
            m = rec.recorded_at.strftime('%b %y') if not rec.is_mock else rec.recorded_at.strftime('%b')
            gw_buckets[m] = {'month': m, 'depth_m_bgl': round(float(rec.water_table_depth_m), 2)}

        sc_buckets = OrderedDict()
        for rec in sc_records[-12:]:
            m = rec.recorded_at.strftime('%d %b %y') if not rec.is_mock else rec.recorded_at.strftime('%b')
            supply = float(rec.water_supply_mld)
            demand = float(rec.water_demand_mld)
            sc_buckets[m] = {
                'period': m,
                'supply_mld': round(supply, 2),
                'demand_mld': round(demand, 2),
                'gap_mld': round(max(0.0, demand - supply), 2),
            }

        counts = {'low': 0, 'moderate': 0, 'high': 0, 'critical': 0}
        for mod_info in module_statuses.values():
            counts[mod_info['risk_level']] += 1
        for pred in preds_qs[:50]:
            counts[pred.risk_level] = counts.get(pred.risk_level, 0) + 1

        recent_alerts = list(alerts_qs[:3])
        recent_predictions = list(preds_qs[:4])
        source = DatasetSource.objects.filter(is_mock=not has_real).first() or DatasetSource.objects.first()

        return Response(
            {
                'study_city': city,
                'study_region': settings.JALNETRA_CONFIG['DEFAULT_STUDY_REGION'],
                'reference_authority': settings.JALNETRA_CONFIG['DEFAULT_ADMIN_AUTHORITY'],
                'is_mock': not has_real,
                'data_source': 'database' if has_real else 'mock',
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
    """Unified RFC 7946 EPSG:4326 GeoJSON overlay serving verified Chennai spatial layers."""

    def get(self, request):
        city = request.query_params.get('city', settings.JALNETRA_CONFIG['DEFAULT_STUDY_CITY'])
        module = request.query_params.get('module', 'flooding')
        location_type = request.query_params.get('location_type')
        include_mock = request.query_params.get('include_mock', '').lower() == 'true'

        if module not in ALLOWED_MAP_MODULES:
            return api_error_response(
                'validation_error',
                'Invalid module filter for risk-map.',
                {'module': [f'Must be one of {sorted(ALLOWED_MAP_MODULES)}.']},
            )

        # Static verified overlay GeoJSON layers (2015/2020 flood hotspots & OSM rivers)
        if module == 'hotspots':
            path = Path('/gis_data/processed/chennai_flood_hotspots_combined_4326.geojson')
            if path.exists():
                doc = json.loads(path.read_text(encoding='utf-8'))
                for f in doc.get('features', []):
                    f.setdefault('properties', {})['is_mock'] = False
                    f['properties']['spatial_resolution'] = 'point_observation'
                    f['properties']['dataset_source'] = 'GCC 2015 & 2020 Flood Hotspots'
                return Response(
                    {
                        'type': 'FeatureCollection',
                        'crs': 'EPSG:4326',
                        'study_city': city,
                        'module': 'hotspots',
                        'is_mock': False,
                        'features': doc.get('features', []),
                    }
                )
            return Response({'type': 'FeatureCollection', 'crs': 'EPSG:4326', 'study_city': city, 'module': 'hotspots', 'is_mock': False, 'features': []})

        if module == 'rivers':
            path = Path('/gis_data/processed/chennai_rivers_4326.geojson')
            if path.exists():
                doc = json.loads(path.read_text(encoding='utf-8'))
                for f in doc.get('features', []):
                    f.setdefault('properties', {})['is_mock'] = False
                    f['properties']['dataset_source'] = 'OpenStreetMap Chennai Waterways'
                return Response(
                    {
                        'type': 'FeatureCollection',
                        'crs': 'EPSG:4326',
                        'study_city': city,
                        'module': 'rivers',
                        'is_mock': False,
                        'features': doc.get('features', []),
                    }
                )
            return Response({'type': 'FeatureCollection', 'crs': 'EPSG:4326', 'study_city': city, 'module': 'rivers', 'is_mock': False, 'features': []})

        qs = Location.objects.select_related('dataset_source').filter(city__iexact=city).filter(
            Q(boundary__isnull=False) | Q(centroid__isnull=False)
        )
        has_real = qs.filter(is_mock=False).exists()
        if not include_mock and has_real:
            qs = qs.filter(is_mock=False)

        if location_type and location_type != 'all':
            qs = qs.filter(location_type=location_type)
        elif has_real:
            if module == 'groundwater':
                qs = qs.filter(location_type='station', supported_modules__contains=['groundwater'])
            elif module == 'contamination':
                qs = qs.filter(location_type='station', supported_modules__contains=['contamination'])
            elif module == 'flooding':
                qs = qs.filter(location_type='zone')
            elif module == 'scarcity':
                qs = qs.filter(location_type='city')

        features = []
        for loc in qs:
            geom = loc.boundary or loc.centroid
            if not geom:
                continue

            metric_label = None
            score = None
            risk_level = None
            res = loc.location_type

            if module == 'groundwater':
                gw = GroundwaterData.objects.filter(location=loc, is_mock=loc.is_mock).order_by('-recorded_at').first()
                if gw:
                    val = float(gw.water_table_depth_m)
                    metric_label = f'{val:.2f} m bgl ({gw.recorded_at:%Y-%m-%d})'
                    score = round(min(1.0, max(0.05, val / 18.0)), 2)
                    risk_level = classify_risk_score(score)
                    res = gw.spatial_resolution
            elif module == 'contamination':
                wq = WaterQualityData.objects.filter(location=loc, is_mock=loc.is_mock).order_by('-sampled_at').first()
                if wq:
                    parts = []
                    if wq.tds_mg_l is not None:
                        parts.append(f'TDS {float(wq.tds_mg_l):.0f} mg/L')
                    if wq.ph is not None:
                        parts.append(f'pH {float(wq.ph):.1f}')
                    if wq.nitrate_mg_l is not None:
                        parts.append(f'NO3 {float(wq.nitrate_mg_l):.1f} mg/L')
                    metric_label = ', '.join(parts) + f' ({wq.sampled_at:%Y-%m-%d})'
                    score = round(min(1.0, max(0.08, (float(wq.tds_mg_l or 0) / 2000.0) * 0.55 + (float(wq.nitrate_mg_l or 0) / 100.0) * 0.45)), 2)
                    risk_level = classify_risk_score(score)
                    res = wq.spatial_resolution
            elif module == 'flooding':
                env = EnvironmentalData.objects.filter(location=loc, drainage_capacity_index__isnull=False, is_mock=loc.is_mock).first()
                if env:
                    drain = float(env.drainage_capacity_index)
                    elev = float(loc.elevation_m) if loc.elevation_m is not None else 7.5
                    score = round(min(1.0, max(0.05, 0.55 * (1.0 - drain) + 0.45 * max(0.0, (15.0 - elev) / 15.0))), 2)
                    risk_level = classify_risk_score(score)
                    metric_label = f'Drain idx {drain:.2f} | Elev {elev:.1f}m'
                    res = env.spatial_resolution
            elif module == 'scarcity':
                env = EnvironmentalData.objects.filter(location=loc, water_supply_mld__isnull=False, is_mock=loc.is_mock).order_by('-recorded_at').first()
                if env:
                    sup = float(env.water_supply_mld)
                    dem = float(env.water_demand_mld)
                    metric_label = f'Reservoir outflow {sup:g} MLD vs City 2027 ref {dem:g} MLD'
                    res = env.spatial_resolution

            pred_qs = Prediction.objects.filter(location=loc)
            if module != 'all':
                pred_qs = pred_qs.filter(module=module)
            latest_pred = pred_qs.first()
            if score is None and latest_pred:
                score = float(latest_pred.risk_score)
                risk_level = latest_pred.risk_level
                res = latest_pred.analysis_resolution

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
                        'module': module,
                        'analysis_resolution': res,
                        'elevation_m': float(loc.elevation_m) if loc.elevation_m is not None else None,
                        'area_sq_km': float(loc.area_sq_km) if loc.area_sq_km is not None else None,
                        'metric_label': metric_label,
                        'risk_score': score,
                        'risk_level': risk_level,
                        'confidence_score': None,
                        'dataset_source': loc.dataset_source.source_organization if loc.dataset_source_id else None,
                        'dataset_date': str(loc.dataset_source.dataset_date) if loc.dataset_source_id else None,
                        'is_mock': loc.is_mock,
                    },
                }
            )

        return Response(
            {
                'type': 'FeatureCollection',
                'crs': settings.JALNETRA_CONFIG['DEFAULT_GEOJSON_CRS'],
                'study_city': city,
                'module': module,
                'is_mock': any(f['properties']['is_mock'] for f in features),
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
    return f'{float(wq.tds_mg_l):.0f} mg/L TDS' if (wq and wq.tds_mg_l is not None) else 'N/A'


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

        source = DatasetSource.objects.filter(is_mock=False).first() or DatasetSource.objects.first()
        any_mock = any(r['is_mock'] for r in rows)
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

        source = DatasetSource.objects.filter(is_mock=False).first() or DatasetSource.objects.first()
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
