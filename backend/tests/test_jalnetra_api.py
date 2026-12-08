import datetime
import uuid
from decimal import Decimal
import pytest
from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.gis.geos import Point
from django.test import override_settings
from rest_framework.test import APIClient

from apps.alerts.models import Alert
from apps.analytics.models import EnvironmentalData
from apps.contamination.models import WaterQualityData
from apps.groundwater.models import GroundwaterData
from apps.locations.models import DatasetSource, Location
from apps.ml_engine.interfaces import (
    predict_contamination,
    predict_flood,
    predict_groundwater,
    predict_scarcity,
)
from apps.ml_engine.models import Prediction

pytestmark = pytest.mark.django_db


@pytest.fixture
def seed_domain_data():
    src = DatasetSource.objects.create(
        name='Test Chennai Dataset',
        module='geography',
        source_organization='Test Authority',
        dataset_date=datetime.date(2026, 12, 1),
        spatial_resolution='zone',
        licence='Synthetic UI Placeholder',
        is_mock=True,
    )
    zone = Location.objects.create(
        name='Test Chennai Zone',
        code='GCC-TEST-Z01',
        location_type='zone',
        city='Chennai',
        population=300000,
        elevation_m=Decimal('4.50'),
        supported_modules=['groundwater', 'scarcity', 'flooding', 'contamination'],
        dataset_source=src,
        is_mock=True,
    )
    station_with_geom = Location.objects.create(
        name='Test Station With Verified Point',
        code='STN-TEST-01',
        location_type='station',
        city='Chennai',
        parent=zone,
        centroid=Point(80.2707, 13.0827, srid=4326),
        elevation_m=Decimal('5.00'),
        supported_modules=['groundwater', 'contamination'],
        dataset_source=src,
        is_mock=True,
    )
    now = datetime.datetime(2026, 12, 6, 12, 0, tzinfo=datetime.timezone.utc)
    GroundwaterData.objects.create(
        location=zone,
        dataset_source=src,
        recorded_at=now,
        spatial_resolution='station',
        water_table_depth_m=Decimal('10.500'),
        extraction_rate_mld=Decimal('11.200'),
        recharge_estimate_mm=Decimal('40.00'),
        is_mock=True,
    )
    EnvironmentalData.objects.create(
        location=zone,
        dataset_source=src,
        recorded_at=now,
        spatial_resolution='zone',
        rainfall_mm=Decimal('150.00'),
        water_supply_mld=Decimal('250.000'),
        water_demand_mld=Decimal('300.000'),
        slope_deg=Decimal('1.20'),
        drainage_capacity_index=Decimal('0.420'),
        impervious_surface_pct=Decimal('75.00'),
        is_mock=True,
    )
    wq = WaterQualityData.objects.create(
        location=station_with_geom,
        dataset_source=src,
        sampled_at=now,
        spatial_resolution='station',
        ph=Decimal('7.30'),
        tds_mg_l=Decimal('680.00'),
        turbidity_ntu=Decimal('3.20'),
        dissolved_oxygen_mg_l=Decimal('5.90'),
        nitrate_mg_l=Decimal('22.00'),
        fecal_coliform_cfu=Decimal('2.00'),
        lab_verified=False,
        is_mock=True,
    )
    alert = Alert.objects.create(
        module='groundwater',
        location=zone,
        severity='high',
        title='Test Groundwater Alert',
        message='Sample warning.',
        status='active',
        is_mock=True,
    )
    return {
        'src': src,
        'zone': zone,
        'station': station_with_geom,
        'wq': wq,
        'alert': alert,
    }


def test_health_endpoint_checks_postgis_and_gdal():
    client = APIClient()
    res = client.get('/api/v1/health/')
    assert res.status_code == 200
    body = res.json()
    assert body['status'] == 'ok'
    assert body['database'] == 'postgis'
    assert body['db_connected'] is True
    assert body['postgis_version']
    assert body['gdal_available'] is True
    assert body['study_city'] == 'Chennai'


def test_jwt_authentication_and_me_profile():
    User = get_user_model()
    User.objects.create_user(
        username='samay_analyst',
        email='samay@jalnetra.local',
        password='StrongTestPassword123!',
        role='analyst',
    )
    client = APIClient()
    login_res = client.post(
        '/api/v1/auth/login/',
        {'username': 'samay_analyst', 'password': 'StrongTestPassword123!'},
        format='json',
    )
    assert login_res.status_code == 200
    token = login_res.json()['access']
    assert login_res.json()['user']['role'] == 'analyst'

    client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
    me_res = client.get('/api/v1/auth/me/')
    assert me_res.status_code == 200
    assert me_res.json()['username'] == 'samay_analyst'


def test_geojson_spatial_query_omits_null_geometry_and_validates_bbox(seed_domain_data):
    client = APIClient()
    res = client.get('/api/v1/locations/geojson/?bbox=80.0,12.8,80.5,13.3')
    assert res.status_code == 200
    body = res.json()
    assert body['type'] == 'FeatureCollection'
    assert body['crs'] == 'EPSG:4326'
    # zone has null geometry so it must be omitted; station_with_geom is inside bbox
    assert len(body['features']) == 1
    assert body['features'][0]['properties']['code'] == 'STN-TEST-01'

    bad_bbox = client.get('/api/v1/locations/geojson/?bbox=999,12,80,13')
    assert bad_bbox.status_code == 400
    assert bad_bbox.json()['error']['code'] == 'validation_error'


def test_ml_engine_interfaces_enforce_contracts_and_null_confidence(seed_domain_data):
    loc_id = str(seed_domain_data['zone'].id)
    gw_out = predict_groundwater(
        {
            'location_id': loc_id,
            'city': 'Chennai',
            'analysis_resolution': 'station',
            'current_depth_m': 10.5,
            'rainfall_mm': 150.0,
            'extraction_rate_mld': 11.2,
            'recharge_estimate_mm': 40.0,
            'horizon_days': 30,
        }
    )
    sc_out = predict_scarcity(
        {
            'location_id': loc_id,
            'city': 'Chennai',
            'analysis_resolution': 'zone',
            'water_supply_mld': 250.0,
            'water_demand_mld': 300.0,
            'population': 300000,
            'rainfall_mm': 150.0,
            'horizon_days': 30,
        }
    )
    fl_out = predict_flood(
        {
            'location_id': loc_id,
            'city': 'Chennai',
            'analysis_resolution': 'zone',
            'rainfall_mm': 150.0,
            'elevation_m': 4.5,
            'slope_deg': 1.2,
            'drainage_capacity_index': 0.42,
            'impervious_surface_pct': 75.0,
        }
    )
    wq_out = predict_contamination(
        {
            'location_id': str(seed_domain_data['station'].id),
            'city': 'Chennai',
            'analysis_resolution': 'station',
            'ph': 7.3,
            'tds_mg_l': 680.0,
            'turbidity_ntu': 3.2,
            'dissolved_oxygen_mg_l': 5.9,
            'nitrate_mg_l': 22.0,
            'fecal_coliform_cfu': 2.0,
            'lab_verified': False,
        }
    )
    for out in (gw_out, sc_out, fl_out, wq_out):
        assert out['is_mock'] is True
        assert out['confidence_score'] is None
        assert out['model_version'] == 'mock-stub-v0'
        assert 0 <= out['risk_score'] <= 1


def test_prediction_endpoints_location_first_and_missing_features_422(seed_domain_data):
    client = APIClient()
    zone_id = str(seed_domain_data['zone'].id)
    station_id = str(seed_domain_data['station'].id)

    # Location-first groundwater prediction using DB features
    gw_res = client.post(
        '/api/v1/groundwater/predict/',
        {'location_id': zone_id, 'horizon_days': 30},
        format='json',
    )
    assert gw_res.status_code == 201
    assert gw_res.json()['confidence_score'] is None
    assert gw_res.json()['is_mock'] is True
    assert Prediction.objects.filter(module='groundwater', location_id=zone_id).count() == 1

    # Missing features on station with no groundwater history must return 422
    missing_res = client.post(
        '/api/v1/groundwater/predict/',
        {'location_id': station_id, 'horizon_days': 30},
        format='json',
    )
    assert missing_res.status_code == 422
    assert missing_res.json()['error']['code'] == 'missing_domain_features'

    # Scarcity prediction
    sc_res = client.post(
        '/api/v1/scarcity/predict/',
        {'location_id': zone_id, 'horizon_days': 30},
        format='json',
    )
    assert sc_res.status_code == 201
    assert sc_res.json()['unit'] == 'MLD'

    # Flooding susceptibility includes non-forecasting disclaimer
    fl_res = client.post(
        '/api/v1/flooding/susceptibility/',
        {'location_id': zone_id, 'overrides': {'rainfall_mm': 200}},
        format='json',
    )
    assert fl_res.status_code == 201
    assert 'not a real-time flood forecast' in fl_res.json()['disclaimer'].lower()

    # Contamination returns evidence_status rather than safe/unsafe claim
    wq_res = client.post(
        '/api/v1/contamination/assess/',
        {'location_id': station_id},
        format='json',
    )
    assert wq_res.status_code == 201
    assert wq_res.json()['evidence_status'] == 'unverified_mock'


def test_alerts_workflow_dashboard_and_csv_export(seed_domain_data):
    client = APIClient()
    alert_id = str(seed_domain_data['alert'].id)

    ack_res = client.patch(f'/api/v1/alerts/{alert_id}/acknowledge/')
    assert ack_res.status_code == 200
    assert ack_res.json()['status'] == 'acknowledged'

    res_res = client.patch(f'/api/v1/alerts/{alert_id}/resolve/')
    assert res_res.status_code == 200
    assert res_res.json()['status'] == 'resolved'

    dash = client.get('/api/v1/analytics/dashboard/')
    assert dash.status_code == 200
    assert dash.json()['study_city'] == 'Chennai'
    assert dash.json()['summary']['locations_monitored'] == 2

    export = client.get('/api/v1/analytics/reports/export/?format=csv')
    assert export.status_code == 200
    assert 'text/csv' in export['Content-Type']


def test_strict_auth_mode_blocks_unauthenticated_write(seed_domain_data):
    client = APIClient()
    strict_cfg = {**settings.JALNETRA_CONFIG, 'ALLOW_DEMO_PUBLIC_WRITES': False}
    with override_settings(JALNETRA_CONFIG=strict_cfg):
        res = client.patch(f"/api/v1/alerts/{seed_domain_data['alert'].id}/acknowledge/")
    assert res.status_code in (401, 403)


def test_real_datasets_are_isolated_from_mock_records_in_api(seed_domain_data):
    from django.contrib.gis.geos import MultiPolygon, Polygon

    real_src = DatasetSource.objects.create(
        name='Verified CGWB Chennai',
        module='groundwater',
        source_organization='CGWB via NWIC',
        dataset_date=datetime.date(2025, 12, 31),
        spatial_resolution='station',
        licence='other-open',
        is_mock=False,
    )
    poly = MultiPolygon(Polygon(((80.2, 13.0), (80.3, 13.0), (80.3, 13.1), (80.2, 13.1), (80.2, 13.0)), srid=4326), srid=4326)
    real_city = Location.objects.create(
        name='Greater Chennai Corporation',
        code='GCC-REAL-CITY',
        location_type='city',
        city='Chennai',
        boundary=poly,
        centroid=Point(80.25, 13.05, srid=4326),
        supported_modules=['scarcity'],
        dataset_source=real_src,
        is_mock=False,
    )
    real_station = Location.objects.create(
        name='ADAYAR_1 (CGWB Well)',
        code='CGWB-ADAYAR_1',
        location_type='station',
        city='Chennai',
        parent=real_city,
        centroid=Point(80.2626, 13.0089, srid=4326),
        supported_modules=['groundwater'],
        dataset_source=real_src,
        is_mock=False,
    )
    GroundwaterData.objects.create(
        location=real_station,
        dataset_source=real_src,
        recorded_at=datetime.datetime(2024, 5, 30, 0, 0, tzinfo=datetime.timezone.utc),
        spatial_resolution='station',
        water_table_depth_m=Decimal('3.560'),
        is_mock=False,
    )

    client = APIClient()
    gw_res = client.get('/api/v1/groundwater/measurements/')
    assert gw_res.status_code == 200
    assert gw_res.json()['is_mock'] is False
    assert gw_res.json()['latest_depth_m'] == 3.56
    assert len(gw_res.json()['comparisons']) == 1

    rmap = client.get('/api/v1/analytics/risk-map/?module=groundwater')
    assert rmap.status_code == 200
    assert rmap.json()['is_mock'] is False
    assert rmap.json()['crs'] == 'EPSG:4326'
    assert len(rmap.json()['features']) == 1
    assert rmap.json()['features'][0]['properties']['code'] == 'CGWB-ADAYAR_1'


def test_query_parameter_validation_returns_400_on_invalid_inputs(seed_domain_data):
    client = APIClient()
    invalid_endpoints = [
        '/api/v1/locations/?parent_id=not-a-uuid',
        '/api/v1/locations/?type=invalid_type',
        '/api/v1/groundwater/measurements/?location_id=not-a-uuid',
        '/api/v1/groundwater/measurements/?from=2025-13-99',
        '/api/v1/groundwater/measurements/?from=2026-06-01&to=2026-01-01',
        '/api/v1/scarcity/assessments/?location_id=bad-uuid',
        '/api/v1/flooding/factors/?location_id=bad-uuid',
        '/api/v1/flooding/factors/?resolution=country',
        '/api/v1/contamination/measurements/?location_id=bad-uuid',
        '/api/v1/alerts/?status=unknown',
        '/api/v1/predictions/?location_id=bad-uuid',
        '/api/v1/analytics/risk-map/?module=invalid_mod',
        '/api/v1/analytics/risk-map/?location_type=country',
        '/api/v1/analytics/trends/?from=not-a-date',
        '/api/v1/analytics/reports/export/?format=xlsx',
    ]
    for url in invalid_endpoints:
        res = client.get(url)
        assert res.status_code == 400, f'Expected 400 for {url}, got {res.status_code}'
        assert res.json()['error']['code'] == 'validation_error'


def test_historical_observation_endpoints_never_fabricate_risk_scores(seed_domain_data):
    client = APIClient()

    gw = client.get('/api/v1/groundwater/measurements/')
    assert gw.status_code == 200
    for item in gw.json()['comparisons']:
        assert item['risk_score'] is None
        assert item['risk_level'] is None
        assert item['observation_only'] is True

    sc = client.get('/api/v1/scarcity/assessments/')
    assert sc.status_code == 200
    for item in sc.json()['zone_breakdown']:
        assert item['risk_score'] is None
        assert item['risk_level'] is None
        assert item['observation_only'] is True

    fl = client.get('/api/v1/flooding/factors/')
    assert fl.status_code == 200
    for item in fl.json()['factors']:
        assert item['susceptibility_score'] is None
        assert item['risk_level'] is None
        assert item['observation_only'] is True

    wq = client.get('/api/v1/contamination/measurements/')
    assert wq.status_code == 200
    for s in wq.json()['samples']:
        assert s['risk_score'] is None
        assert s['risk_level'] is None
        assert s['observation_only'] is True
        assert s['potability_status'] in ('undetermined_insufficient_lab_evidence', 'lab_record_available')

    dash = client.get('/api/v1/analytics/dashboard/')
    assert dash.status_code == 200
    for mod in dash.json()['summary']['module_statuses'].values():
        assert mod['risk_score'] is None
        assert mod['risk_level'] is None
        assert mod['observation_only'] is True


def test_risk_map_ward_queries_bounded_and_source_geometry_preserved(seed_domain_data):
    from django.contrib.gis.geos import MultiPolygon, Polygon
    from django.db import connection
    from django.test.utils import CaptureQueriesContext

    real_src = DatasetSource.objects.create(
        name='GCC 2022 Boundary Test',
        module='geography',
        source_organization='GCC',
        dataset_date=datetime.date(2022, 1, 1),
        spatial_resolution='ward',
        licence='Open Data',
        is_mock=False,
    )
    now = datetime.datetime(2026, 12, 1, 0, 0, tzinfo=datetime.timezone.utc)

    # Create a complex polygon with many tiny collinear vertices to exercise read-only simplification
    ring = [(80.20 + i * 0.0001, 13.00) for i in range(10)]
    ring += [(80.201, 13.00 + i * 0.0001) for i in range(1, 10)]
    ring += [(80.20, 13.001), (80.20, 13.00)]
    poly = MultiPolygon(Polygon(ring, srid=4326), srid=4326)
    original_num_coords = poly.num_coords

    wards = []
    for idx in range(25):
        ward = Location.objects.create(
            name=f'Test Ward {idx}',
            code=f'GCC-W-{idx:03d}',
            location_type='ward',
            city='Chennai',
            boundary=poly,
            elevation_m=Decimal('4.00'),
            supported_modules=['flooding'],
            dataset_source=real_src,
            is_mock=False,
        )
        wards.append(ward)
        EnvironmentalData.objects.create(
            location=ward,
            dataset_source=real_src,
            recorded_at=now,
            spatial_resolution='ward',
            drainage_capacity_index=Decimal('0.500'),
            is_mock=False,
        )

    client = APIClient()
    with CaptureQueriesContext(connection) as ctx:
        res = client.get('/api/v1/analytics/risk-map/?module=flooding&location_type=ward')
    assert res.status_code == 200
    body = res.json()
    assert len(body['features']) == 25
    assert body['simplified_topology'] is True
    assert len(ctx.captured_queries) <= 6, f'Expected <= 6 SQL queries, ran {len(ctx.captured_queries)}'
    for feat in body['features']:
        assert feat['properties']['risk_score'] is None
        assert feat['properties']['observation_only'] is True

    # Ensure PostGIS source geometry in DB was never mutated by simplify=true
    refreshed = Location.objects.get(pk=wards[0].pk)
    assert refreshed.boundary.num_coords == original_num_coords
    assert refreshed.boundary.valid

    full_res = client.get('/api/v1/locations/geojson/?type=ward&simplify=false')
    assert full_res.status_code == 200
    assert full_res.json()['simplified_topology'] is False
    assert full_res.json()['features'][0]['geometry']['coordinates'][0][0]

