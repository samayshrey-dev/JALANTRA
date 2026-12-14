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


def test_scarcity_reservoirs_city_resolution_and_limitation(seed_domain_data):
    real_src = DatasetSource.objects.create(
        name='CMWSSB Six-Reservoir Test Source',
        module='scarcity',
        source_organization='CMWSSB',
        dataset_date=datetime.date(2026, 12, 7),
        spatial_resolution='city',
        licence='Public Portal Data',
        is_mock=False,
    )
    city_loc = Location.objects.create(
        name='Greater Chennai Corporation',
        code='GCC-CITY',
        location_type='city',
        city='Chennai',
        dataset_source=real_src,
        is_mock=False,
    )
    EnvironmentalData.objects.create(
        location=city_loc,
        dataset_source=real_src,
        recorded_at=datetime.datetime(2026, 12, 7, 0, 0, tzinfo=datetime.timezone.utc),
        spatial_resolution='city',
        water_supply_mld=Decimal('1653.880'),
        water_demand_mld=Decimal('1230.000'),
        is_mock=False,
    )

    client = APIClient()
    res = client.get('/api/v1/scarcity/reservoirs/')
    assert res.status_code == 200
    body = res.json()
    assert body['spatial_resolution'] == 'city'
    assert body['is_mock'] is False
    assert 'unavailable publicly' in body['resolution_limitation']
    assert len(body['reservoirs']) == 6
    assert body['summary']['reservoir_count'] == 6
    assert body['summary']['wtp_total_installed_capacity_mld'] == 1687.0

    assess = client.get('/api/v1/scarcity/assessments/')
    assert assess.status_code == 200
    assert assess.json()['spatial_resolution'] == 'city'
    # Never fabricate zone breakdown when real macro city data is returned
    assert assess.json()['zone_breakdown'] == []
    assert len(assess.json()['reservoirs']) == 6


def test_groundwater_range_filters_multistation_and_rainfall_correlation(seed_domain_data):
    gw_src = DatasetSource.objects.create(
        name='CGWB Historical Test',
        module='groundwater',
        source_organization='CGWB',
        dataset_date=datetime.date(2025, 1, 30),
        spatial_resolution='station',
        licence='Open',
        is_mock=False,
    )
    st1 = Location.objects.create(
        name='Station One', code='STN-1', location_type='station', city='Chennai', dataset_source=gw_src, is_mock=False
    )
    st2 = Location.objects.create(
        name='Station Two', code='STN-2', location_type='station', city='Chennai', dataset_source=gw_src, is_mock=False
    )
    rain_st = Location.objects.create(
        name='Chennai Rain Gauge', code='RAIN-1', location_type='station', city='Chennai', dataset_source=gw_src, is_mock=False
    )

    # 8 quarterly points spanning 2016..2025 + co-occurring rainfall for 7 months in 2023-2025
    dates_depths = [
        (datetime.datetime(2016, 1, 15, tzinfo=datetime.timezone.utc), Decimal('14.000')),
        (datetime.datetime(2021, 5, 15, tzinfo=datetime.timezone.utc), Decimal('12.000')),
        (datetime.datetime(2023, 2, 15, tzinfo=datetime.timezone.utc), Decimal('10.000')),
        (datetime.datetime(2023, 8, 15, tzinfo=datetime.timezone.utc), Decimal('9.000')),
        (datetime.datetime(2023, 11, 15, tzinfo=datetime.timezone.utc), Decimal('7.500')),
        (datetime.datetime(2024, 5, 15, tzinfo=datetime.timezone.utc), Decimal('8.500')),
        (datetime.datetime(2024, 11, 15, tzinfo=datetime.timezone.utc), Decimal('6.000')),
        (datetime.datetime(2025, 1, 15, tzinfo=datetime.timezone.utc), Decimal('5.500')),
    ]
    for dt, d in dates_depths:
        GroundwaterData.objects.create(
            location=st1, dataset_source=gw_src, recorded_at=dt, spatial_resolution='station', water_table_depth_m=d, is_mock=False
        )
        GroundwaterData.objects.create(
            location=st2, dataset_source=gw_src, recorded_at=dt, spatial_resolution='station', water_table_depth_m=d + Decimal('1.000'), is_mock=False
        )
        if dt.year >= 2023:
            EnvironmentalData.objects.create(
                location=rain_st,
                dataset_source=gw_src,
                recorded_at=dt,
                spatial_resolution='station',
                rainfall_mm=Decimal(str(round(250.0 - float(d) * 15.0, 2))),
                is_mock=False,
            )

    client = APIClient()
    bad_range = client.get('/api/v1/groundwater/measurements/?range=2y')
    assert bad_range.status_code == 400

    res_1y = client.get(f'/api/v1/groundwater/measurements/?location_id={st1.id}&range=1y')
    assert res_1y.status_code == 200
    assert res_1y.json()['descriptive_stats']['observation_count'] == 3

    res_all = client.get(
        f'/api/v1/groundwater/measurements/?location_id={st1.id}&location_ids={st1.id},{st2.id}&range=all'
    )
    assert res_all.status_code == 200
    body = res_all.json()
    assert body['is_extrapolated'] is False
    assert body['descriptive_stats']['min_depth_m'] == 5.5
    assert body['descriptive_stats']['max_depth_m'] == 14.0
    assert body['descriptive_stats']['median_depth_m'] == 8.75
    assert body['descriptive_stats']['net_observed_change_m'] == -8.5
    assert len(body['station_series']) == 2
    assert body['rainfall_correlation']['paired_months'] == 6
    assert body['rainfall_correlation']['pearson_r'] is not None


def test_flood_factors_parses_swd_cflows_hotspots_for_ward_and_zone(seed_domain_data):
    fl_src = DatasetSource.objects.create(
        name='GCC SWD + CFLOWS Test',
        module='flooding',
        source_organization='GCC + NCCR',
        dataset_date=datetime.date(2023, 6, 1),
        spatial_resolution='ward',
        licence='Open + CC-BY-NC-SA',
        is_mock=False,
    )
    ward = Location.objects.create(
        name='Ward 100',
        code='W100',
        location_type='ward',
        city='Chennai',
        area_sq_km=Decimal('2.0000'),
        elevation_m=Decimal('4.20'),
        dataset_source=fl_src,
        is_mock=False,
    )
    EnvironmentalData.objects.create(
        location=ward,
        dataset_source=fl_src,
        recorded_at=datetime.datetime(2023, 6, 1, tzinfo=datetime.timezone.utc),
        spatial_resolution='ward',
        drainage_capacity_index=Decimal('0.610'),
        source_reference='SWD:12segs/2400m|HS:3|CFLOWS_HI_KM2:0.450',
        is_mock=False,
    )

    client = APIClient()
    res = client.get('/api/v1/flooding/factors/?resolution=ward')
    assert res.status_code == 200
    body = res.json()
    assert body['is_real_time_forecast'] is False
    item = body['factors'][0]
    assert item['drain_segments_count'] == 12
    assert item['drain_length_km'] == 2.4
    assert item['drainage_density_km_per_sq_km'] == 1.2
    assert item['historical_hotspot_count'] == 3
    assert item['cflows_high_hazard_sq_km'] == 0.45
    assert item['cflows_hazard_overlap_pct'] == 22.5
    assert item['susceptibility_score'] is None
    assert body['susceptibility_summary']['total_historical_hotspots'] == 3


def test_contamination_source_separation_completeness_stats_and_pagination(seed_domain_data):
    tn_src = DatasetSource.objects.create(
        name='TN SW GW Ground Water Quality Manual Half-Yearly (Chennai)',
        module='contamination',
        source_organization='TN SW GW',
        dataset_date=datetime.date(2025, 1, 1),
        spatial_resolution='station',
        licence='Open',
        is_mock=False,
    )
    cpcb_src = DatasetSource.objects.create(
        name='CPCB NWMP Surface Water Quality Manual (Chennai, 2021-2025)',
        module='contamination',
        source_organization='CPCB',
        dataset_date=datetime.date(2025, 1, 1),
        spatial_resolution='station',
        licence='Open',
        is_mock=False,
    )
    gw_well = Location.objects.create(
        name='Well WQ 1', code='WQ-GW-1', location_type='station', city='Chennai', dataset_source=tn_src, is_mock=False
    )
    river_stn = Location.objects.create(
        name='Adyar River', code='WQ-CPCB-1', location_type='station', city='Chennai', dataset_source=cpcb_src, is_mock=False
    )
    WaterQualityData.objects.create(
        location=gw_well,
        dataset_source=tn_src,
        sampled_at=datetime.datetime(2024, 1, 10, tzinfo=datetime.timezone.utc),
        spatial_resolution='station',
        ph=Decimal('7.40'),
        tds_mg_l=Decimal('920.00'),
        nitrate_mg_l=Decimal('52.00'),
        lab_verified=False,
        is_mock=False,
    )
    WaterQualityData.objects.create(
        location=river_stn,
        dataset_source=cpcb_src,
        sampled_at=datetime.datetime(2024, 6, 10, tzinfo=datetime.timezone.utc),
        spatial_resolution='station',
        ph=Decimal('7.10'),
        dissolved_oxygen_mg_l=Decimal('4.80'),
        fecal_coliform_cfu=Decimal('120.00'),
        lab_verified=False,
        is_mock=False,
    )

    client = APIClient()
    bad_src = client.get('/api/v1/contamination/measurements/?source_type=unknown')
    assert bad_src.status_code == 400

    res_tn = client.get('/api/v1/contamination/measurements/?source_type=groundwater_tn&page=1&page_size=10')
    assert res_tn.status_code == 200
    tn_body = res_tn.json()
    assert tn_body['count'] == 1
    assert tn_body['potability_assessment_supported'] is False
    assert tn_body['completeness']['dissolved_oxygen_mg_l']['completeness_pct'] == 0.0
    assert tn_body['completeness']['tds_mg_l']['completeness_pct'] == 100.0
    assert 'tds_above_500_mg_l' in tn_body['results'][0]['bis_reference_exceedances']
    assert 'nitrate_above_45_mg_l' in tn_body['results'][0]['bis_reference_exceedances']

    res_cpcb = client.get('/api/v1/contamination/measurements/?source_type=surface_cpcb')
    assert res_cpcb.status_code == 200
    assert res_cpcb.json()['count'] == 1
    assert res_cpcb.json()['completeness']['dissolved_oxygen_mg_l']['completeness_pct'] == 100.0
    assert res_cpcb.json()['station_stats'][0]['location_name'] == 'Adyar River'


def test_pagination_provenance_registry_and_historical_csv_json_export(seed_domain_data):
    client = APIClient()

    # Create extra locations to verify pagination page=1 & page=2
    for idx in range(3):
        Location.objects.create(
            name=f'Extra Zone {idx}',
            code=f'GCC-EX-{idx}',
            location_type='zone',
            city='Chennai',
            dataset_source=seed_domain_data['src'],
            is_mock=False,
        )

    loc_p1 = client.get('/api/v1/locations/?page=1&page_size=2')
    assert loc_p1.status_code == 200
    assert loc_p1.json()['count'] == 3
    assert len(loc_p1.json()['results']) == 2
    assert loc_p1.json()['total_pages'] == 2
    assert loc_p1.json()['next'] is not None

    alerts_p1 = client.get('/api/v1/alerts/?page=1&page_size=5')
    assert alerts_p1.status_code == 200
    assert 'results' in alerts_p1.json()
    assert 'count' in alerts_p1.json()

    preds_p1 = client.get('/api/v1/predictions/?page=1&page_size=5')
    assert preds_p1.status_code == 200
    assert 'results' in preds_p1.json()

    ds_res = client.get('/api/v1/locations/datasets/?include_mock=true')
    assert ds_res.status_code == 200
    assert ds_res.json()['count'] >= 1
    assert 'record_counts' in ds_res.json()['results'][0]

    prov_res = client.get('/api/v1/analytics/provenance/?include_mock=true')
    assert prov_res.status_code == 200
    assert prov_res.json()['count'] == ds_res.json()['count']

    trends_hist = client.get('/api/v1/analytics/trends/?report_type=historical&include_mock=true')
    assert trends_hist.status_code == 200
    assert len(trends_hist.json()['historical_observations']) >= 1
    assert trends_hist.json()['historical_vs_predicted'] == []

    csv_exp = client.get('/api/v1/analytics/reports/export/?format=csv&report_type=historical&include_mock=true')
    assert csv_exp.status_code == 200
    csv_text = csv_exp.content.decode('utf-8')
    assert 'historical_observation' in csv_text
    assert 'Provenance Source' in csv_text
    assert 'ml_prediction' not in csv_text

    json_exp = client.get('/api/v1/analytics/reports/export/?format=json&report_type=historical&include_mock=true')
    assert json_exp.status_code == 200
    assert json_exp.json()['predictions'] == []
    assert len(json_exp.json()['historical_observations']) >= 1


def test_auth_login_register_refresh_rotation_and_logout_blacklist():
    User = get_user_model()
    client = APIClient()

    bad_login = client.post(
        '/api/v1/auth/login/',
        {'username': 'nonexistent', 'password': 'wrong-password'},
        format='json',
    )
    assert bad_login.status_code == 401

    reg_res = client.post(
        '/api/v1/auth/register/',
        {
            'username': 'chennai_viewer',
            'email': 'viewer@jalnetra.example',
            'password': 'StrongPassword!42',
            'organization': 'Public Resident Portal',
            'role': 'admin',
        },
        format='json',
    )
    assert reg_res.status_code == 201
    reg_payload = reg_res.json()
    assert reg_payload['user']['role'] == 'viewer'
    assert User.objects.get(username='chennai_viewer').role == 'viewer'

    client.credentials(HTTP_AUTHORIZATION=f"Bearer {reg_payload['access']}")
    me_res = client.get('/api/v1/auth/me/')
    assert me_res.status_code == 200
    assert me_res.json()['role'] == 'viewer'

    elev_res = client.patch('/api/v1/auth/me/', {'role': 'admin'}, format='json')
    assert elev_res.status_code == 403
    assert elev_res.json()['error']['code'] == 'permission_denied'

    org_res = client.patch(
        '/api/v1/auth/me/',
        {'organization': 'Updated Civic Group'},
        format='json',
    )
    assert org_res.status_code == 200
    assert org_res.json()['organization'] == 'Updated Civic Group'

    refresh_res = client.post(
        '/api/v1/auth/refresh/',
        {'refresh': reg_payload['refresh']},
        format='json',
    )
    assert refresh_res.status_code == 200
    rotated_refresh = refresh_res.json()['refresh']
    assert rotated_refresh != reg_payload['refresh']

    # Reusing the rotated/blacklisted refresh token is rejected
    reused_res = client.post(
        '/api/v1/auth/refresh/',
        {'refresh': reg_payload['refresh']},
        format='json',
    )
    assert reused_res.status_code == 401

    logout_res = client.post(
        '/api/v1/auth/logout/',
        {'refresh': rotated_refresh},
        format='json',
    )
    assert logout_res.status_code == 200

    after_logout = client.post(
        '/api/v1/auth/refresh/',
        {'refresh': rotated_refresh},
        format='json',
    )
    assert after_logout.status_code == 401


def test_rbac_permission_matrix_and_admin_user_management(seed_domain_data):
    User = get_user_model()
    viewer = User.objects.create_user(
        username='rbac_viewer',
        email='rbac_viewer@jalnetra.example',
        password='Password123!',
        role='viewer',
    )
    analyst = User.objects.create_user(
        username='rbac_analyst',
        email='rbac_analyst@jalnetra.example',
        password='Password123!',
        role='analyst',
    )
    admin = User.objects.create_user(
        username='rbac_admin',
        email='rbac_admin@jalnetra.example',
        password='Password123!',
        role='admin',
    )

    alert = Alert.objects.first()
    loc = Location.objects.filter(location_type='zone').first()
    predict_payload = {
        'location_id': str(loc.id),
        'horizon_days': 30,
        'current_depth_m': 10.5,
        'rainfall_mm': 120.0,
        'extraction_rate_mld': 9.8,
    }

    anon_client = APIClient()
    viewer_client = APIClient()
    analyst_client = APIClient()
    admin_client = APIClient()

    for user_obj, cli in ((viewer, viewer_client), (analyst, analyst_client), (admin, admin_client)):
        tok = cli.post(
            '/api/v1/auth/login/',
            {'username': user_obj.username, 'password': 'Password123!'},
            format='json',
        )
        assert tok.status_code == 200
        cli.credentials(HTTP_AUTHORIZATION=f"Bearer {tok.json()['access']}")

    # /auth/users/ strict admin boundary
    assert anon_client.get('/api/v1/auth/users/').status_code == 401
    assert viewer_client.get('/api/v1/auth/users/').status_code == 403
    assert analyst_client.get('/api/v1/auth/users/').status_code == 403
    users_list = admin_client.get('/api/v1/auth/users/')
    assert users_list.status_code == 200
    assert users_list.json()['count'] >= 3

    created_user = admin_client.post(
        '/api/v1/auth/users/',
        {
            'username': 'new_hydro_analyst',
            'email': 'hydro@jalnetra.example',
            'password': 'StrongPassword!99',
            'role': 'analyst',
            'organization': 'WRD Telemetry',
        },
        format='json',
    )
    assert created_user.status_code == 201
    created_id = created_user.json()['id']
    assert created_user.json()['role'] == 'analyst'

    patched_user = admin_client.patch(
        f'/api/v1/auth/users/{created_id}/',
        {'role': 'viewer', 'is_active': False},
        format='json',
    )
    assert patched_user.status_code == 200
    assert patched_user.json()['role'] == 'viewer'
    assert patched_user.json()['is_active'] is False

    self_demote = admin_client.patch(
        f'/api/v1/auth/users/{admin.id}/',
        {'role': 'viewer'},
        format='json',
    )
    assert self_demote.status_code == 400

    # Operational writes with strict production flag vs demo-public-write flag
    with override_settings(
        JALNETRA_CONFIG={**settings.JALNETRA_CONFIG, 'ALLOW_DEMO_PUBLIC_WRITES': False}
    ):
        assert anon_client.patch(f'/api/v1/alerts/{alert.id}/acknowledge/', {}, format='json').status_code == 401
        assert viewer_client.patch(f'/api/v1/alerts/{alert.id}/acknowledge/', {}, format='json').status_code == 403
        assert viewer_client.post('/api/v1/groundwater/predict/', predict_payload, format='json').status_code == 403
        assert analyst_client.post('/api/v1/groundwater/predict/', predict_payload, format='json').status_code == 201

    with override_settings(
        JALNETRA_CONFIG={**settings.JALNETRA_CONFIG, 'ALLOW_DEMO_PUBLIC_WRITES': True}
    ):
        # Authenticated viewer MUST stay blocked even in public demo mode
        assert viewer_client.patch(f'/api/v1/alerts/{alert.id}/acknowledge/', {}, format='json').status_code == 403
        assert anon_client.post('/api/v1/groundwater/predict/', predict_payload, format='json').status_code == 201

    # Observation sync requires Admin
    assert viewer_client.post('/api/v1/alerts/sync-observations/', {}, format='json').status_code == 403
    assert analyst_client.post('/api/v1/alerts/sync-observations/', {}, format='json').status_code == 403
    assert admin_client.post('/api/v1/alerts/sync-observations/', {'city': 'Chennai'}, format='json').status_code == 200


def test_alerts_filters_detail_audit_trail_and_bis_observation_sync(seed_domain_data):
    from apps.alerts.models import AlertAuditLog
    from apps.alerts.views import sync_verified_observation_alerts

    User = get_user_model()
    analyst = User.objects.create_user(
        username='alert_analyst',
        email='alert_analyst@jalnetra.example',
        password='Password123!',
        role='analyst',
    )
    admin = User.objects.create_user(
        username='alert_admin',
        email='alert_admin@jalnetra.example',
        password='Password123!',
        role='admin',
    )

    real_src = DatasetSource.objects.create(
        name='CGWB Chennai Water Quality Verified Test',
        module='contamination',
        source_organization='CGWB',
        dataset_date=datetime.date(2024, 1, 15),
        spatial_resolution='station',
        licence='Open Government Data',
        is_mock=False,
    )
    exceed_loc = Location.objects.create(
        name='Verified Exceedance Station',
        code='CGWB-WQ-EXCEED',
        location_type='station',
        city='Chennai',
        centroid=Point(80.24, 13.06, srid=4326),
        supported_modules=['contamination'],
        dataset_source=real_src,
        is_mock=False,
    )
    ok_loc = Location.objects.create(
        name='Verified Baseline Station',
        code='CGWB-WQ-OK',
        location_type='station',
        city='Chennai',
        centroid=Point(80.22, 13.02, srid=4326),
        supported_modules=['contamination'],
        dataset_source=real_src,
        is_mock=False,
    )
    sample_dt = datetime.datetime(2024, 5, 20, 8, 30, tzinfo=datetime.timezone.utc)
    WaterQualityData.objects.create(
        location=exceed_loc,
        dataset_source=real_src,
        sampled_at=sample_dt,
        spatial_resolution='station',
        ph=Decimal('7.40'),
        tds_mg_l=Decimal('1120.00'),
        nitrate_mg_l=Decimal('56.40'),
        lab_verified=True,
        is_mock=False,
    )
    WaterQualityData.objects.create(
        location=ok_loc,
        dataset_source=real_src,
        sampled_at=sample_dt,
        spatial_resolution='station',
        ph=Decimal('7.20'),
        tds_mg_l=Decimal('490.00'),
        nitrate_mg_l=Decimal('18.00'),
        lab_verified=True,
        is_mock=False,
    )

    admin_cli = APIClient()
    admin_tok = admin_cli.post('/api/v1/auth/login/', {'username': 'alert_admin', 'password': 'Password123!'}, format='json').json()
    admin_cli.credentials(HTTP_AUTHORIZATION=f"Bearer {admin_tok['access']}")

    sync_res = admin_cli.post('/api/v1/alerts/sync-observations/', {'city': 'Chennai'}, format='json')
    assert sync_res.status_code == 200
    assert sync_res.json()['created_alerts'] == 1
    assert sync_verified_observation_alerts(city='Chennai') == 0

    real_list = admin_cli.get(f'/api/v1/alerts/?location_id={exceed_loc.id}&module=contamination')
    assert real_list.status_code == 200
    payload = real_list.json()
    assert payload['is_mock'] is False
    assert payload['count'] == 1
    assert payload['status_counts']['active'] == 1
    alert_row = payload['results'][0]
    assert alert_row['source_type'] == 'observation_rule'
    assert alert_row['severity'] == 'high'
    assert len(alert_row['audit_history']) == 1
    assert alert_row['audit_history'][0]['action'] == 'created'

    mock_inc = admin_cli.get('/api/v1/alerts/?include_mock=true')
    assert mock_inc.status_code == 200
    assert mock_inc.json()['count'] == 2

    analyst_cli = APIClient()
    analyst_tok = analyst_cli.post('/api/v1/auth/login/', {'username': 'alert_analyst', 'password': 'Password123!'}, format='json').json()
    analyst_cli.credentials(HTTP_AUTHORIZATION=f"Bearer {analyst_tok['access']}")

    ack_res = analyst_cli.patch(
        f"/api/v1/alerts/{alert_row['id']}/acknowledge/",
        {'note': 'Field sampling van dispatched'},
        format='json',
    )
    assert ack_res.status_code == 200
    assert ack_res.json()['status'] == 'acknowledged'
    assert ack_res.json()['acknowledged_by_username'] == 'alert_analyst'

    res_res = analyst_cli.patch(
        f"/api/v1/alerts/{alert_row['id']}/resolve/",
        {'note': 'Follow-up lab verification logged'},
        format='json',
    )
    assert res_res.status_code == 200
    assert res_res.json()['status'] == 'resolved'

    detail_res = analyst_cli.get(f"/api/v1/alerts/{alert_row['id']}/")
    assert detail_res.status_code == 200
    detail = detail_res.json()
    assert len(detail['audit_history']) == 3
    actions = [entry['action'] for entry in detail['audit_history']]
    assert actions == ['resolved', 'acknowledged', 'created'] or set(actions) == {'created', 'acknowledged', 'resolved'}
    notes = {entry['action']: entry['note'] for entry in detail['audit_history']}
    assert notes['acknowledged'] == 'Field sampling van dispatched'
    assert notes['resolved'] == 'Follow-up lab verification logged'
    assert AlertAuditLog.objects.filter(alert_id=alert_row['id']).count() == 3


def test_readiness_resilience_logging_filter_and_gis_overlay_fallback(monkeypatch, tmp_path):
    import logging
    from django.db import OperationalError
    from jalnetra_backend.exceptions import standardized_exception_handler
    from jalnetra_backend.logging_utils import SensitiveDataFilter

    client = APIClient()

    ready_res = client.get('/api/v1/ready/')
    assert ready_res.status_code == 200
    assert ready_res.json()['status'] == 'ready'
    assert ready_res.json()['checks']['database'] is True
    assert ready_res.json()['checks']['postgis'] is True
    assert ready_res.json()['checks']['gdal'] is True
    assert ready_res.json()['checks']['migrations_applied'] is True

    # Sensitive log filter masks tokens and credentials cleanly
    flt = SensitiveDataFilter()
    rec = logging.LogRecord(
        name='jalnetra.test',
        level=logging.INFO,
        pathname=__file__,
        lineno=1,
        msg='Authorization: Bearer eyJhbGciOi.secretTokenValue password=MySecretPassword!',
        args=(),
        exc_info=None,
    )
    assert flt.filter(rec) is True
    assert 'secretTokenValue' not in rec.msg
    assert 'MySecretPassword' not in rec.msg
    assert '[REDACTED]' in rec.msg

    # OperationalError is converted into clean 503 JSON without DB string exposure
    handled = standardized_exception_handler(
        OperationalError('FATAL: password authentication failed for user jalnetra_user'),
        {'view': 'TestView'},
    )
    assert handled.status_code == 503
    assert handled.data['error']['code'] == 'service_unavailable'
    assert 'jalnetra_user' not in handled.data['error']['message']

    # HealthCheckView masks underlying exception details on DB outage
    def _boom():
        raise OperationalError('connection to postgres://user:supersecret@db:5432 failed')

    monkeypatch.setattr('jalnetra_backend.urls.connection.cursor', _boom)
    degraded = client.get('/api/v1/health/')
    assert degraded.status_code == 503
    assert degraded.json()['status'] == 'degraded'
    assert 'supersecret' not in degraded.json()['detail']

    # GIS overlay endpoint degrades cleanly to empty features when missing/malformed
    bad_dir = tmp_path / 'gis'
    bad_dir.mkdir()
    (bad_dir / 'chennai_rivers_4326.geojson').write_text('{bad-json', encoding='utf-8')
    with override_settings(
        JALNETRA_CONFIG={**settings.JALNETRA_CONFIG, 'GIS_PROCESSED_DIR': str(bad_dir)}
    ):
        rivers_res = client.get('/api/v1/analytics/risk-map/?module=rivers')
        assert rivers_res.status_code == 200
        assert rivers_res.json()['is_mock'] is False
        assert rivers_res.json()['features'] == []


def test_real_city_endpoints_never_leak_seeded_mock_predictions(seed_domain_data):
    real_src = DatasetSource.objects.create(
        name='Verified Real Chennai Baseline',
        module='geography',
        source_organization='GCC',
        dataset_date=datetime.date(2022, 1, 1),
        spatial_resolution='ward',
        licence='Open Data',
        is_mock=False,
    )
    real_zone = Location.objects.create(
        name='Real GCC Zone 1',
        code='GCC-REAL-Z01',
        location_type='zone',
        city='Chennai',
        centroid=Point(80.28, 13.12, srid=4326),
        supported_modules=['groundwater', 'flooding'],
        dataset_source=real_src,
        is_mock=False,
    )
    GroundwaterData.objects.create(
        location=real_zone,
        dataset_source=real_src,
        recorded_at=datetime.datetime(2025, 1, 10, 0, 0, tzinfo=datetime.timezone.utc),
        spatial_resolution='station',
        water_table_depth_m=Decimal('6.250'),
        is_mock=False,
    )
    # Seed a mock Prediction attached to mock fixture while NO real Predictions exist
    mock_loc = seed_domain_data['zone']
    Prediction.objects.create(
        module='groundwater',
        location=mock_loc,
        analysis_resolution='zone',
        input_snapshot={'current_depth_m': 10.5},
        input_provenance={'source': 'mock'},
        predicted_value=Decimal('11.10'),
        prediction_unit='m_bgl',
        risk_score=Decimal('0.62'),
        risk_level='high',
        confidence_score=None,
        warnings=['Mock stub'],
        is_mock=True,
    )

    cli = APIClient()

    dash = cli.get('/api/v1/analytics/dashboard/')
    assert dash.status_code == 200
    dash_js = dash.json()
    assert dash_js['is_mock'] is False
    assert dash_js['recent_predictions'] == []
    assert all(band['count'] == 0 for band in dash_js['risk_distribution'])
    for mod in dash_js['summary']['module_statuses'].values():
        assert mod['risk_score'] is None
        assert mod['observation_only'] is True

    trends = cli.get('/api/v1/analytics/trends/?report_type=all')
    assert trends.status_code == 200
    tr_js = trends.json()
    assert tr_js['is_mock'] is False
    assert tr_js['historical_vs_predicted'] == []
    assert len(tr_js['historical_observations']) >= 1
    assert all(row['is_mock'] is False for row in tr_js['historical_observations'])

    export_all = cli.get('/api/v1/analytics/reports/export/?format=json&report_type=all')
    assert export_all.status_code == 200
    exp_js = export_all.json()
    assert exp_js['is_mock'] is False
    assert exp_js['predictions'] == []

    # Opt-in include_mock=true explicitly exposes mock predictions
    export_mock = cli.get('/api/v1/analytics/reports/export/?format=json&report_type=all&include_mock=true')
    assert export_mock.status_code == 200
    assert len(export_mock.json()['predictions']) == 1


def test_phase5a_dataset_temporal_metadata_and_completeness():
    from importlib import import_module
    from django.apps import apps

    mig3 = import_module('apps.locations.migrations.0003_datasetsource_temporal_metadata')
    mig4 = import_module('apps.locations.migrations.0004_datasetsource_lineage_fields')
    tn_src = DatasetSource.objects.create(
        name='TN SW GW Ground Water Quality Manual Half-Yearly (Chennai)',
        module='contamination',
        source_organization='TN SW GW via NWIC',
        dataset_date=datetime.date(2025, 12, 31),
        spatial_resolution='station',
        licence='other-nc',
        is_mock=False,
    )
    swd_src = DatasetSource.objects.create(
        name='Chennai GCC 2023 SWD Survey + CFLOWS 2019 + FABDEM Terrain (Static Susceptibility)',
        module='flooding',
        source_organization='GCC + NCCR + FABDEM',
        dataset_date=datetime.date(2023, 6, 1),
        spatial_resolution='ward',
        licence='Public Domain + CC BY-NC-SA 4.0',
        is_mock=False,
    )
    mock_src = DatasetSource.objects.create(
        name='Synthetic Mock Seed Source',
        module='geography',
        source_organization='Test Mock Generator',
        dataset_date=datetime.date(2026, 12, 1),
        spatial_resolution='zone',
        licence='Synthetic',
        is_mock=True,
    )
    mig3.backfill_temporal_metadata(apps, None)
    mig4.backfill_lineage_fields(apps, None)
    tn_src.refresh_from_db()
    swd_src.refresh_from_db()
    mock_src.refresh_from_db()

    assert tn_src.dataset_date == datetime.date(2023, 7, 13)
    assert tn_src.temporal_start == datetime.date(1972, 8, 1)
    assert tn_src.temporal_end == datetime.date(2023, 7, 13)
    assert tn_src.publication_date is None
    assert tn_src.source_updated_date == datetime.date(2023, 7, 13)
    assert tn_src.data_classification == 'real'
    assert swd_src.data_classification == 'derived'
    assert mock_src.data_classification == 'mock'

    st = Location.objects.create(
        name='TN WQ Probe',
        code='WQ-TN-TEST-1',
        location_type='station',
        city='Chennai',
        centroid=Point(80.25, 13.02, srid=4326),
        dataset_source=tn_src,
        is_mock=False,
    )
    WaterQualityData.objects.create(
        location=st,
        dataset_source=tn_src,
        sampled_at=datetime.datetime(2023, 7, 13, 0, 0, tzinfo=datetime.timezone.utc),
        spatial_resolution='station',
        ph=Decimal('7.40'),
        tds_mg_l=Decimal('620.00'),
        fecal_coliform_cfu=None,
        is_mock=False,
    )
    WaterQualityData.objects.create(
        location=st,
        dataset_source=tn_src,
        sampled_at=datetime.datetime(2022, 1, 10, 0, 0, tzinfo=datetime.timezone.utc),
        spatial_resolution='station',
        ph=Decimal('7.20'),
        tds_mg_l=None,
        fecal_coliform_cfu=None,
        is_mock=False,
    )

    cli = APIClient()
    res = cli.get('/api/v1/locations/datasets/?classification=real&search=TN+SW+GW')
    assert res.status_code == 200
    rows = res.json()['results']
    assert len(rows) == 1
    tn_row = rows[0]
    assert tn_row['data_classification'] == 'real'
    assert tn_row['publication_date'] is None
    assert tn_row['source_updated_date'] == '2023-07-13'
    assert tn_row['ingested_at'] is not None
    assert tn_row['observation_date_range'] == {'start': '1972-08-01', 'end': '2023-07-13'}
    assert tn_row['observed_range'] == {'min_date': '2022-01-10', 'max_date': '2023-07-13'}
    assert tn_row['parameter_completeness']['ph'] == 100.0
    assert tn_row['parameter_completeness']['tds_mg_l'] == 50.0
    assert tn_row['parameter_completeness']['fecal_coliform_cfu'] == 0.0
    assert 'non-mock' not in tn_row['freshness_note'].lower()

    # Derived classification filter excludes real/mock rows cleanly
    derived_res = cli.get('/api/v1/locations/datasets/?classification=derived')
    assert derived_res.status_code == 200
    assert [r['id'] for r in derived_res.json()['results']] == [str(swd_src.id)]


def test_phase5a_cgwb_station_alias_grouping_evidence_and_zero_readings():
    src = DatasetSource.objects.create(
        name='CGWB Ground Water Level Manual Quarterly (Chennai)',
        module='groundwater',
        source_organization='CGWB via NWIC',
        dataset_date=datetime.date(2025, 1, 30),
        spatial_resolution='station',
        licence='other-open',
        is_mock=False,
    )
    # 1) Verified co-located alias pair (55 m apart, non-conflicting dates, incl. valid 0.0 m reading)
    kk_a = Location.objects.create(
        name='K.K.Nagar (CGWB Well)',
        code='CGWB-K.K.NAGAR',
        location_type='station',
        city='Chennai',
        centroid=Point(80.2083, 13.0417, srid=4326),
        supported_modules=['groundwater'],
        dataset_source=src,
        is_mock=False,
    )
    kk_b = Location.objects.create(
        name='KK.Nagar (CGWB Well)',
        code='CGWB-KK.NAGAR',
        location_type='station',
        city='Chennai',
        centroid=Point(80.2086, 13.0419, srid=4326),
        supported_modules=['groundwater'],
        dataset_source=src,
        is_mock=False,
    )
    # 2) Divergent & spatially separated pair (> 250m and conflicting same-date reading) — MUST NOT merge
    ad_a = Location.objects.create(
        name='Adyar (CGWB Well)',
        code='CGWB-ADYAR',
        location_type='station',
        city='Chennai',
        centroid=Point(80.2667, 13.0167, srid=4326),
        supported_modules=['groundwater'],
        dataset_source=src,
        is_mock=False,
    )
    ad_b = Location.objects.create(
        name='ADAYAR_1 (CGWB Well)',
        code='CGWB-ADAYAR_1',
        location_type='station',
        city='Chennai',
        centroid=Point(80.2627, 13.0089, srid=4326),
        supported_modules=['groundwater'],
        dataset_source=src,
        is_mock=False,
    )
    GroundwaterData.objects.create(
        location=kk_a,
        dataset_source=src,
        recorded_at=datetime.datetime(2023, 5, 15, 0, 0, tzinfo=datetime.timezone.utc),
        spatial_resolution='station',
        water_table_depth_m=Decimal('0.000'),
        is_mock=False,
    )
    GroundwaterData.objects.create(
        location=kk_b,
        dataset_source=src,
        recorded_at=datetime.datetime(2024, 5, 15, 0, 0, tzinfo=datetime.timezone.utc),
        spatial_resolution='station',
        water_table_depth_m=Decimal('2.500'),
        is_mock=False,
    )
    GroundwaterData.objects.create(
        location=ad_a,
        dataset_source=src,
        recorded_at=datetime.datetime(2025, 1, 30, 0, 0, tzinfo=datetime.timezone.utc),
        spatial_resolution='station',
        water_table_depth_m=Decimal('1.100'),
        is_mock=False,
    )
    GroundwaterData.objects.create(
        location=ad_b,
        dataset_source=src,
        recorded_at=datetime.datetime(2025, 1, 30, 0, 0, tzinfo=datetime.timezone.utc),
        spatial_resolution='station',
        water_table_depth_m=Decimal('2.630'),
        is_mock=False,
    )

    cli = APIClient()
    res = cli.get('/api/v1/groundwater/measurements/')
    assert res.status_code == 200
    js = res.json()

    # Original station identifiers preserved untouched
    names = {c['location_name'] for c in js['comparisons']}
    assert names == {'K.K.Nagar (CGWB Well)', 'KK.Nagar (CGWB Well)', 'Adyar (CGWB Well)', 'ADAYAR_1 (CGWB Well)'}

    # Zero reading preserved cleanly
    kk_a_row = next(c for c in js['comparisons'] if c['code'] == 'CGWB-K.K.NAGAR')
    assert kk_a_row['latest_depth_m'] == 0.0
    assert kk_a_row['min_depth_m'] == 0.0
    assert kk_a_row['is_aliased_group'] is True

    # Adyar divergent pair is NEVER merged and appears in unverified_name_pairs
    ad_a_row = next(c for c in js['comparisons'] if c['code'] == 'CGWB-ADYAR')
    assert ad_a_row['is_aliased_group'] is False
    assert len(js['alias_groups']) == 1
    assert js['alias_groups'][0]['alias_group_id'] == 'cgwb-kknagar-pair'
    assert js['alias_groups'][0]['net_observed_change_m'] == 2.5
    assert len(js['unverified_name_pairs']) == 1
    assert js['unverified_name_pairs'][0]['merged'] is False
    assert js['unverified_name_pairs'][0]['divergent_shared_dates'] == 1


def test_phase5a_location_profile_separated_stations_empty_ward_and_queries(django_assert_num_queries):
    from django.contrib.gis.geos import MultiPolygon, Polygon as GeosPolygon

    src = DatasetSource.objects.create(
        name='GCC Test GIS Source',
        module='flooding',
        source_organization='GCC',
        dataset_date=datetime.date(2023, 6, 1),
        spatial_resolution='ward',
        licence='Open',
        is_mock=False,
    )
    poly_a = MultiPolygon(
        GeosPolygon(((80.24, 13.00), (80.26, 13.00), (80.26, 13.02), (80.24, 13.02), (80.24, 13.00))),
        srid=4326,
    )
    poly_empty = MultiPolygon(
        GeosPolygon(((80.10, 12.90), (80.11, 12.90), (80.11, 12.91), (80.10, 12.91), (80.10, 12.90))),
        srid=4326,
    )
    ward_a = Location.objects.create(
        name='Ward 170 Kotturpuram',
        code='GCC-W-170',
        location_type='ward',
        city='Chennai',
        boundary=poly_a,
        centroid=Point(80.25, 13.01, srid=4326),
        area_sq_km=Decimal('2.0000'),
        elevation_m=Decimal('3.20'),
        supported_modules=['flooding'],
        dataset_source=src,
        is_mock=False,
    )
    ward_empty = Location.objects.create(
        name='Ward 999 Empty Perimeter',
        code='GCC-W-999',
        location_type='ward',
        city='Chennai',
        boundary=poly_empty,
        centroid=Point(80.105, 12.905, srid=4326),
        area_sq_km=Decimal('1.0000'),
        elevation_m=None,
        supported_modules=['flooding'],
        dataset_source=src,
        is_mock=False,
    )
    EnvironmentalData.objects.create(
        location=ward_a,
        dataset_source=src,
        recorded_at=datetime.datetime(2023, 6, 1, 0, 0, tzinfo=datetime.timezone.utc),
        spatial_resolution='ward',
        drainage_capacity_index=Decimal('0.420'),
        source_reference='SWD:120segs/4500m|HS:4|CFLOWS_HI_KM2:0.500',
        is_mock=False,
    )
    st_inside = Location.objects.create(
        name='Kotturpuram (CGWB Well)',
        code='CGWB-KOTTUR',
        location_type='station',
        city='Chennai',
        centroid=Point(80.251, 13.011, srid=4326),
        supported_modules=['groundwater'],
        dataset_source=src,
        is_mock=False,
    )
    st_edge = Location.objects.create(
        name='Perimeter Touching (CGWB Well)',
        code='CGWB-EDGE',
        location_type='station',
        city='Chennai',
        centroid=Point(80.260, 13.010, srid=4326),  # lies strictly on east edge of poly_a
        supported_modules=['groundwater'],
        dataset_source=src,
        is_mock=False,
    )
    st_nearby = Location.objects.create(
        name='Outside Nearby (CGWB Well)',
        code='CGWB-NEARBY-OUT',
        location_type='station',
        city='Chennai',
        centroid=Point(80.270, 13.010, srid=4326),  # ~2.1 km east of ward_a centroid, outside poly_a
        supported_modules=['groundwater'],
        dataset_source=src,
        is_mock=False,
    )
    st_mock = Location.objects.create(
        name='Mock Hidden Well',
        code='MOCK-ST-1',
        location_type='station',
        city='Chennai',
        centroid=Point(80.252, 13.012, srid=4326),
        supported_modules=['groundwater'],
        dataset_source=src,
        is_mock=True,
    )
    for st, depth, mk in ((st_inside, '5.400', False), (st_edge, '6.000', False), (st_nearby, '7.100', False), (st_mock, '9.900', True)):
        GroundwaterData.objects.create(
            location=st,
            dataset_source=src,
            recorded_at=datetime.datetime(2025, 1, 20, 0, 0, tzinfo=datetime.timezone.utc),
            spatial_resolution='station',
            water_table_depth_m=Decimal(depth),
            is_mock=mk,
        )

    cli = APIClient()
    assert cli.get('/api/v1/locations/not-a-uuid/profile/').status_code == 400
    assert cli.get(f'/api/v1/locations/{st_mock.id}/profile/').status_code == 404

    with django_assert_num_queries(12, exact=False):
        prof = cli.get(f'/api/v1/locations/{ward_a.id}/profile/')
    assert prof.status_code == 200
    pjs = prof.json()
    assert pjs['monitoring_stations']['ward_average_computed'] is False
    inside_codes = [s['code'] for s in pjs['monitoring_stations']['inside_ward']['groundwater']]
    nearby_codes = [s['code'] for s in pjs['monitoring_stations']['nearby_within_5km']['groundwater']]
    assert inside_codes == ['CGWB-KOTTUR']
    assert 'CGWB-EDGE' in nearby_codes
    assert 'CGWB-NEARBY-OUT' in nearby_codes
    assert 'MOCK-ST-1' not in inside_codes

    # Empty ward with zero environmental or station data degrades cleanly without fake defaults
    empty_res = cli.get(f'/api/v1/locations/{ward_empty.id}/profile/')
    assert empty_res.status_code == 200
    ejs = empty_res.json()
    assert ejs['terrain_and_infrastructure'] is None
    assert ejs['monitoring_stations']['inside_ward']['groundwater'] == []
    assert ejs['monitoring_stations']['nearby_within_5km']['groundwater'] == []


def test_phase5a_two_location_comparison_compatibility_and_invalid_inputs():
    from django.contrib.gis.geos import MultiPolygon, Polygon as GeosPolygon

    tn_src = DatasetSource.objects.create(
        name='TN SW GW Test WQ',
        module='contamination',
        source_organization='TN SW GW',
        dataset_date=datetime.date(2023, 7, 13),
        spatial_resolution='station',
        licence='other-nc',
        is_mock=False,
    )
    cpcb_src = DatasetSource.objects.create(
        name='CPCB NWMP Test WQ',
        module='contamination',
        source_organization='CPCB',
        dataset_date=datetime.date(2021, 12, 3),
        spatial_resolution='station',
        licence='other-open',
        is_mock=False,
    )
    poly_a = MultiPolygon(
        GeosPolygon(((80.24, 13.00), (80.26, 13.00), (80.26, 13.02), (80.24, 13.02), (80.24, 13.00))),
        srid=4326,
    )
    poly_b = MultiPolygon(
        GeosPolygon(((80.26, 13.00), (80.28, 13.00), (80.28, 13.02), (80.26, 13.02), (80.26, 13.00))),
        srid=4326,
    )
    ward_a = Location.objects.create(
        name='Ward 170 Kotturpuram',
        code='GCC-W-170',
        location_type='ward',
        city='Chennai',
        boundary=poly_a,
        centroid=Point(80.25, 13.01, srid=4326),
        area_sq_km=Decimal('2.0000'),
        elevation_m=Decimal('3.20'),
        dataset_source=tn_src,
        is_mock=False,
    )
    ward_b = Location.objects.create(
        name='Ward 175 Velachery',
        code='GCC-W-175',
        location_type='ward',
        city='Chennai',
        boundary=poly_b,
        centroid=Point(80.27, 13.01, srid=4326),
        area_sq_km=Decimal('3.0000'),
        elevation_m=Decimal('6.50'),
        dataset_source=tn_src,
        is_mock=False,
    )
    gw_old = Location.objects.create(
        name='Legacy 2000 Well',
        code='CGWB-OLD-2000',
        location_type='station',
        city='Chennai',
        centroid=Point(80.24, 13.01, srid=4326),
        dataset_source=tn_src,
        is_mock=False,
    )
    gw_new = Location.objects.create(
        name='Modern 2025 Well',
        code='CGWB-NEW-2025',
        location_type='station',
        city='Chennai',
        centroid=Point(80.25, 13.01, srid=4326),
        dataset_source=tn_src,
        is_mock=False,
    )
    GroundwaterData.objects.create(
        location=gw_old,
        dataset_source=tn_src,
        recorded_at=datetime.datetime(2000, 1, 10, 0, 0, tzinfo=datetime.timezone.utc),
        spatial_resolution='station',
        water_table_depth_m=Decimal('4.000'),
        is_mock=False,
    )
    GroundwaterData.objects.create(
        location=gw_new,
        dataset_source=tn_src,
        recorded_at=datetime.datetime(2025, 1, 10, 0, 0, tzinfo=datetime.timezone.utc),
        spatial_resolution='station',
        water_table_depth_m=Decimal('7.000'),
        is_mock=False,
    )
    wq_gw = Location.objects.create(
        name='TN Borewell WQ',
        code='WQ-TN-1',
        location_type='station',
        city='Chennai',
        centroid=Point(80.22, 13.03, srid=4326),
        dataset_source=tn_src,
        is_mock=False,
    )
    wq_surf = Location.objects.create(
        name='CPCB Lake WQ',
        code='WQ-CPCB-1',
        location_type='station',
        city='Chennai',
        centroid=Point(80.23, 13.03, srid=4326),
        dataset_source=cpcb_src,
        is_mock=False,
    )
    WaterQualityData.objects.create(
        location=wq_gw,
        dataset_source=tn_src,
        sampled_at=datetime.datetime(2021, 6, 1, 0, 0, tzinfo=datetime.timezone.utc),
        spatial_resolution='station',
        tds_mg_l=Decimal('700.00'),
        is_mock=False,
    )
    WaterQualityData.objects.create(
        location=wq_surf,
        dataset_source=cpcb_src,
        sampled_at=datetime.datetime(2021, 6, 15, 0, 0, tzinfo=datetime.timezone.utc),
        spatial_resolution='station',
        tds_mg_l=Decimal('350.00'),
        is_mock=False,
    )

    cli = APIClient()
    assert cli.get('/api/v1/analytics/compare/?location_a=invalid').status_code == 400

    cmp_same = cli.get(f'/api/v1/analytics/compare/?location_a={ward_a.id}&location_b={ward_b.id}')
    assert cmp_same.status_code == 200
    cjs = cmp_same.json()
    assert cjs['comparability']['same_granularity'] is True
    elev_delta = next(m for m in cjs['comparable_metrics'] if m['key'] == 'elevation_m')
    assert elev_delta['delta_b_minus_a'] == 3.3

    # Mixed granularity withheld
    cmp_mixed = cli.get(f'/api/v1/analytics/compare/?location_a={ward_a.id}&location_b={gw_new.id}')
    assert cmp_mixed.status_code == 200
    assert cmp_mixed.json()['comparable_metrics'] == []
    assert cmp_mixed.json()['comparability']['is_scientifically_comparable'] is False

    # Disjoint observation dates (2000 vs 2025) withheld
    cmp_disjoint = cli.get(f'/api/v1/analytics/compare/?location_a={gw_old.id}&location_b={gw_new.id}')
    assert cmp_disjoint.status_code == 200
    djs = cmp_disjoint.json()
    assert djs['comparability']['periods_comparable'] is False
    assert djs['comparable_metrics'] == []
    assert len(djs['comparability']['skipped_comparisons']) >= 1

    # Overlapping start (2000..2005 vs 2000..2025) with >730d end skew is also withheld
    GroundwaterData.objects.create(
        location=gw_new,
        dataset_source=tn_src,
        recorded_at=datetime.datetime(2000, 1, 10, 0, 0, tzinfo=datetime.timezone.utc),
        spatial_resolution='station',
        water_table_depth_m=Decimal('3.500'),
        is_mock=False,
    )
    cmp_skew = cli.get(f'/api/v1/analytics/compare/?location_a={gw_old.id}&location_b={gw_new.id}')
    assert cmp_skew.status_code == 200
    assert cmp_skew.json()['comparability']['periods_comparable'] is False
    assert cmp_skew.json()['comparable_metrics'] == []

    # Groundwater WQ vs Surface CPCB WQ withheld
    cmp_media = cli.get(f'/api/v1/analytics/compare/?location_a={wq_gw.id}&location_b={wq_surf.id}')
    assert cmp_media.status_code == 200
    wjs = cmp_media.json()
    assert wjs['comparable_metrics'] == []
    assert any('source media' in r.lower() for r in wjs['comparability']['incompatibility_reasons'])





