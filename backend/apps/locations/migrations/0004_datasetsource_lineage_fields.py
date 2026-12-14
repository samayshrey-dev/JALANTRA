import datetime
from django.db import migrations, models


LINEAGE_METADATA_BACKFILL = {
    'Greater Chennai Corporation 2022 Ward Boundaries': {
        'publication_date': datetime.date(2022, 1, 1),
        'source_updated_date': datetime.date(2022, 1, 1),
        'geographic_coverage': 'Chennai (Greater Chennai Corporation — 200 Wards, 15 Zones)',
        'data_classification': 'real',
    },
    'CGWB Ground Water Level Manual Quarterly (Chennai)': {
        'publication_date': None,
        'source_updated_date': datetime.date(2025, 1, 30),
        'geographic_coverage': 'Chennai District — 33 CGWB Monitoring Stations',
        'data_classification': 'real',
    },
    'TN SW GW Telemetry Hourly Rainfall (Chennai Area)': {
        'publication_date': None,
        'source_updated_date': datetime.date(2025, 12, 31),
        'geographic_coverage': 'Chennai Area Rain Telemetry Stations (TN SW GW)',
        'data_classification': 'derived',
    },
    'IMD DistrictWise Daily Rainfall (Chennai)': {
        'publication_date': datetime.date(2026, 12, 7),
        'source_updated_date': datetime.date(2026, 12, 7),
        'geographic_coverage': 'Chennai District (District-Wide Aggregate)',
        'data_classification': 'real',
    },
    'CMWSSB Six-Reservoir Storage & Macro Supply Context (Chennai)': {
        'publication_date': datetime.date(2026, 12, 7),
        'source_updated_date': datetime.date(2026, 12, 7),
        'geographic_coverage': 'Chennai City Macro / 6 Supply Reservoirs',
        'data_classification': 'real',
    },
    'Chennai GCC 2023 SWD Survey + CFLOWS 2019 + FABDEM Terrain (Static Susceptibility)': {
        'publication_date': datetime.date(2023, 6, 1),
        'source_updated_date': datetime.date(2023, 6, 1),
        'geographic_coverage': 'Chennai (200 GCC Wards & 15 Zones, EPSG:32644)',
        'data_classification': 'derived',
    },
    'TN SW GW Ground Water Quality Manual Half-Yearly (Chennai)': {
        'publication_date': None,
        'source_updated_date': datetime.date(2023, 7, 13),
        'geographic_coverage': 'Chennai District — 61 TN SW GW Borewell Stations',
        'data_classification': 'real',
    },
    'CPCB NWMP Surface Water Quality Manual (Chennai, 2021-2025)': {
        'publication_date': None,
        'source_updated_date': datetime.date(2021, 12, 3),
        'geographic_coverage': 'Chennai Lakes & Waterways — 16 CPCB NWMP Stations',
        'data_classification': 'real',
    },
}


def backfill_lineage_fields(apps, schema_editor):
    DatasetSource = apps.get_model('locations', 'DatasetSource')
    for ds in DatasetSource.objects.all():
        if ds.is_mock:
            ds.data_classification = 'mock'
            if not ds.geographic_coverage:
                ds.geographic_coverage = f'Synthetic Chennai Placeholder ({ds.spatial_resolution})'
            ds.save(update_fields=['data_classification', 'geographic_coverage'])
            continue

        meta = LINEAGE_METADATA_BACKFILL.get(ds.name)
        if meta:
            ds.publication_date = meta['publication_date']
            ds.source_updated_date = meta['source_updated_date']
            ds.geographic_coverage = meta['geographic_coverage']
            ds.data_classification = meta['data_classification']
        else:
            if ds.source_updated_date is None:
                ds.source_updated_date = ds.temporal_end or ds.dataset_date
            if not ds.geographic_coverage:
                ds.geographic_coverage = f'Chennai ({ds.spatial_resolution} resolution)'
            ds.data_classification = 'real'
        ds.save(
            update_fields=[
                'publication_date',
                'source_updated_date',
                'geographic_coverage',
                'data_classification',
            ]
        )


class Migration(migrations.Migration):

    dependencies = [
        ('locations', '0003_datasetsource_temporal_metadata'),
    ]

    operations = [
        migrations.AddField(
            model_name='datasetsource',
            name='data_classification',
            field=models.CharField(
                choices=[
                    ('real', 'Real Observation'),
                    ('derived', 'Derived Product'),
                    ('mock', 'Mock Fixture'),
                ],
                default='real',
                max_length=20,
            ),
        ),
        migrations.AddField(
            model_name='datasetsource',
            name='geographic_coverage',
            field=models.CharField(blank=True, default='', max_length=180),
        ),
        migrations.AddField(
            model_name='datasetsource',
            name='publication_date',
            field=models.DateField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name='datasetsource',
            name='source_updated_date',
            field=models.DateField(blank=True, null=True),
        ),
        migrations.RunPython(backfill_lineage_fields, migrations.RunPython.noop),
    ]
