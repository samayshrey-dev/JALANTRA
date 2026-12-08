"""Idempotent management command to seed explicitly labeled Phase 3 mock Chennai baseline data."""
import datetime
import uuid
from decimal import Decimal
from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.alerts.models import Alert
from apps.analytics.models import EnvironmentalData
from apps.contamination.models import WaterQualityData
from apps.groundwater.models import GroundwaterData
from apps.locations.models import DatasetSource, Location
from apps.ml_engine.models import Prediction

DATASET_SOURCE_ID = uuid.UUID('00000000-0000-4000-8000-000000000001')

MOCK_LOCATION_ROWS = [
    {
        'id': uuid.UUID('11111111-1111-4111-8111-111111111101'),
        'code': 'GCC-Z04-TONDIARPET',
        'name': 'North Chennai Reference Zone (Mock)',
        'location_type': 'zone',
        'population': 485000,
        'elevation_m': Decimal('4.80'),
        'supported_modules': ['groundwater', 'scarcity', 'flooding', 'contamination'],
    },
    {
        'id': uuid.UUID('11111111-1111-4111-8111-111111111102'),
        'code': 'GCC-Z09-TEYNAMPET',
        'name': 'Central Chennai Reference Zone (Mock)',
        'location_type': 'zone',
        'population': 612000,
        'elevation_m': Decimal('6.40'),
        'supported_modules': ['groundwater', 'scarcity', 'flooding', 'contamination'],
    },
    {
        'id': uuid.UUID('11111111-1111-4111-8111-111111111103'),
        'code': 'GCC-Z13-ADYAR',
        'name': 'Adyar Basin Reference Zone (Mock)',
        'location_type': 'zone',
        'population': 528000,
        'elevation_m': Decimal('5.20'),
        'supported_modules': ['scarcity', 'flooding', 'contamination'],
    },
    {
        'id': uuid.UUID('11111111-1111-4111-8111-111111111104'),
        'code': 'GCC-Z15-SHOLINGANALLUR',
        'name': 'South Coastal Reference Zone (Mock)',
        'location_type': 'zone',
        'population': 440000,
        'elevation_m': Decimal('3.10'),
        'supported_modules': ['groundwater', 'flooding'],
    },
    {
        'id': uuid.UUID('22222222-2222-4222-8222-222222222201'),
        'code': 'STN-GW-01',
        'name': 'Observation Station Alpha (Mock)',
        'location_type': 'station',
        'population': None,
        'elevation_m': Decimal('5.90'),
        'supported_modules': ['groundwater', 'contamination'],
    },
    {
        'id': uuid.UUID('22222222-2222-4222-8222-222222222202'),
        'code': 'STN-GW-02',
        'name': 'Observation Station Beta (Mock)',
        'location_type': 'station',
        'population': None,
        'elevation_m': Decimal('3.60'),
        'supported_modules': ['groundwater', 'contamination'],
    },
]


class Command(BaseCommand):
    help = 'Seed idempotent placeholder Chennai mock data (all tagged is_mock=True).'

    def handle(self, *args, **options):
        if Location.objects.filter(id=MOCK_LOCATION_ROWS[0]['id']).exists():
            self.stdout.write('Mock Chennai seed data already present; skipping.')
            return

        src, _ = DatasetSource.objects.get_or_create(
            id=DATASET_SOURCE_ID,
            defaults={
                'name': 'JALNETRA Phase 3 Mock Adapter Dataset',
                'module': 'geography',
                'source_organization': 'JALNETRA Placeholder Generator (Non-Production)',
                'dataset_date': datetime.date(2026, 12, 7),
                'spatial_resolution': 'zone',
                'licence': 'Synthetic UI Placeholder — Not Real Environmental Data',
                'is_mock': True,
                'notes': 'No ward polygons or survey coordinates are fabricated.',
            },
        )

        locs = {}
        for row in MOCK_LOCATION_ROWS:
            loc, _ = Location.objects.get_or_create(
                id=row['id'],
                defaults={
                    'code': row['code'],
                    'name': row['name'],
                    'location_type': row['location_type'],
                    'city': 'Chennai',
                    'state': 'Tamil Nadu',
                    'country': 'India',
                    'boundary': None,
                    'centroid': None,
                    'population': row['population'],
                    'elevation_m': row['elevation_m'],
                    'supported_modules': row['supported_modules'],
                    'dataset_source': src,
                    'is_mock': True,
                },
            )
            locs[str(loc.id)] = loc

        # Monthly series timestamps Jul-Dec 2026
        months = [
            datetime.datetime(2026, m, 15, 10, 0, tzinfo=datetime.timezone.utc)
            for m in (7, 8, 9, 10, 11, 12)
        ]

        gw_depths = {
            '11111111-1111-4111-8111-111111111101': [9.4, 9.8, 10.1, 8.9, 7.8, 8.1],
            '11111111-1111-4111-8111-111111111102': [12.1, 12.6, 12.9, 11.4, 10.2, 10.6],
            '22222222-2222-4222-8222-222222222201': [11.2, 11.7, 12.0, 10.7, 9.5, 9.9],
        }
        for loc_id, depths in gw_depths.items():
            for dt, depth in zip(months, depths):
                GroundwaterData.objects.create(
                    location=locs[loc_id],
                    dataset_source=src,
                    recorded_at=dt,
                    spatial_resolution='station',
                    water_table_depth_m=Decimal(str(depth)),
                    aquifer_type='Alluvial (Mock)',
                    extraction_rate_mld=Decimal('12.500'),
                    recharge_estimate_mm=Decimal('45.00'),
                    source_reference=f'mock-gw-{loc_id[-2:]}-{dt.month}',
                    is_mock=True,
                )

        # Supply/demand + flooding terrain records
        supply_series = [810, 830, 860, 915, 945, 925]
        demand_series = [985, 995, 990, 970, 960, 965]
        rain_series = [90, 115, 140, 268, 330, 155]
        for dt, sup, dem, rain in zip(months, supply_series, demand_series, rain_series):
            EnvironmentalData.objects.create(
                location=locs['11111111-1111-4111-8111-111111111102'],
                dataset_source=src,
                recorded_at=dt,
                spatial_resolution='zone',
                rainfall_mm=Decimal(str(rain)),
                water_supply_mld=Decimal(str(sup)),
                water_demand_mld=Decimal(str(dem)),
                slope_deg=Decimal('2.10'),
                drainage_capacity_index=Decimal('0.630'),
                impervious_surface_pct=Decimal('77.00'),
                source_reference=f'mock-env-central-{dt.month}',
                is_mock=True,
            )

        zone_env_snapshots = [
            ('11111111-1111-4111-8111-111111111101', 295, 325, 165, 1.2, 0.45, 81),
            ('11111111-1111-4111-8111-111111111103', 290, 255, 155, 1.5, 0.52, 69),
            ('11111111-1111-4111-8111-111111111104', 185, 220, 185, 0.8, 0.38, 74),
        ]
        for loc_id, sup, dem, rain, slope, drain, imp in zone_env_snapshots:
            EnvironmentalData.objects.create(
                location=locs[loc_id],
                dataset_source=src,
                recorded_at=months[-1],
                spatial_resolution='zone',
                rainfall_mm=Decimal(str(rain)),
                water_supply_mld=Decimal(str(sup)),
                water_demand_mld=Decimal(str(dem)),
                slope_deg=Decimal(str(slope)),
                drainage_capacity_index=Decimal(str(drain)),
                impervious_surface_pct=Decimal(str(imp)),
                source_reference=f'mock-env-{loc_id[-2:]}',
                is_mock=True,
            )

        # Water quality samples (lab_verified=False for mock records)
        wq_rows = [
            ('22222222-2222-4222-8222-222222222201', 7.2, 640, 3.4, 6.1, 18.5, 0, 'station'),
            ('22222222-2222-4222-8222-222222222202', 8.1, 1280, 6.8, 4.3, 48.2, 14, 'station'),
            ('11111111-1111-4111-8111-111111111101', 7.4, 890, 4.9, 5.2, 31.0, 4, 'zone'),
        ]
        for idx, (loc_id, ph, tds, turb, do, nit, col, res) in enumerate(wq_rows):
            WaterQualityData.objects.create(
                location=locs[loc_id],
                dataset_source=src,
                sampled_at=timezone.now() - datetime.timedelta(hours=(idx + 1) * 6),
                spatial_resolution=res,
                ph=Decimal(str(ph)),
                tds_mg_l=Decimal(str(tds)),
                turbidity_ntu=Decimal(str(turb)),
                dissolved_oxygen_mg_l=Decimal(str(do)),
                nitrate_mg_l=Decimal(str(nit)),
                fecal_coliform_cfu=Decimal(str(col)),
                lab_verified=False,
                source_reference=f'mock-wq-{idx + 1}',
                is_mock=True,
            )

        # Sample mock Predictions (confidence_score always None)
        pred_seeds = [
            ('groundwater', '11111111-1111-4111-8111-111111111102', 'station', 11.4, 'm_bgl', 0.58, 'high', 30),
            ('scarcity', '11111111-1111-4111-8111-111111111101', 'zone', 62.5, 'MLD', 0.44, 'moderate', 30),
            ('flooding', '11111111-1111-4111-8111-111111111104', 'zone', 0.78, 'index_0_1', 0.78, 'critical', None),
            ('contamination', '22222222-2222-4222-8222-222222222202', 'station', 0.68, 'index_0_1', 0.68, 'high', None),
        ]
        for mod, loc_id, res, val, unit, score, level, horizon in pred_seeds:
            Prediction.objects.create(
                module=mod,
                location=locs[loc_id],
                analysis_resolution=res,
                input_snapshot={'seed': True},
                input_provenance={'source': 'seed_mock_chennai'},
                predicted_value=Decimal(str(val)),
                prediction_unit=unit,
                risk_score=Decimal(str(score)),
                risk_level=level,
                confidence_score=None,
                horizon_days=horizon,
                warnings=['Mock adapter seed output — pending Member 1 trained model.'],
                is_mock=True,
            )

        # Sample mock Alerts
        alert_seeds = [
            (
                'flooding',
                '11111111-1111-4111-8111-111111111104',
                'critical',
                'active',
                'Elevated terrain susceptibility index (Mock)',
                'Low drainage index (0.38) combined with high impervious cover (74%) places sample zone in provisional Critical susceptibility band.',
            ),
            (
                'groundwater',
                '11111111-1111-4111-8111-111111111102',
                'high',
                'active',
                'Seasonal groundwater depth decline observed (Mock)',
                'Sample borewell reading indicates 10.6 m bgl with elevated extraction pressure relative to pre-monsoon baseline.',
            ),
            (
                'contamination',
                '22222222-2222-4222-8222-222222222202',
                'high',
                'acknowledged',
                'TDS & nitrate indicator threshold exceeded (Mock)',
                'Mock sample indicates TDS 1,280 mg/L and Nitrate 48.2 mg/L; requires lab verification before classification.',
            ),
            (
                'scarcity',
                '11111111-1111-4111-8111-111111111101',
                'warning',
                'resolved',
                'Supply-demand deficit narrowed post-rainfall (Mock)',
                'Mock supply-demand gap decreased across the simulated seasonal cycle.',
            ),
        ]
        for mod, loc_id, sev, st, title, msg in alert_seeds:
            Alert.objects.create(
                module=mod,
                location=locs[loc_id],
                severity=sev,
                status=st,
                title=title,
                message=msg,
                is_mock=True,
            )

        self.stdout.write(self.style.SUCCESS('Seeded mock Chennai Phase 3 baseline data.'))
