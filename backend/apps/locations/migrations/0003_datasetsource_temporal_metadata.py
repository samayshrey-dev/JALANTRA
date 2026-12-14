import datetime
from django.db import migrations, models


TEMPORAL_METADATA_BACKFILL = {
    'Greater Chennai Corporation 2022 Ward Boundaries': {
        'dataset_date': datetime.date(2022, 1, 1),
        'temporal_start': datetime.date(2022, 1, 1),
        'temporal_end': datetime.date(2022, 1, 1),
        'update_frequency': 'Static Administrative Boundary',
    },
    'CGWB Ground Water Level Manual Quarterly (Chennai)': {
        'dataset_date': datetime.date(2025, 1, 30),
        'temporal_start': datetime.date(1996, 1, 5),
        'temporal_end': datetime.date(2025, 1, 30),
        'update_frequency': 'Quarterly (Manual)',
    },
    'TN SW GW Telemetry Hourly Rainfall (Chennai Area)': {
        'dataset_date': datetime.date(2025, 12, 31),
        'temporal_start': datetime.date(2021, 1, 1),
        'temporal_end': datetime.date(2025, 12, 31),
        'update_frequency': 'Telemetry (Daily Aggregated)',
    },
    'IMD DistrictWise Daily Rainfall (Chennai)': {
        'dataset_date': datetime.date(2026, 12, 7),
        'temporal_start': datetime.date(2026, 8, 19),
        'temporal_end': datetime.date(2026, 12, 7),
        'update_frequency': 'Daily',
    },
    'CMWSSB Six-Reservoir Storage & Macro Supply Context (Chennai)': {
        'dataset_date': datetime.date(2026, 12, 7),
        'temporal_start': datetime.date(2026, 12, 7),
        'temporal_end': datetime.date(2026, 12, 7),
        'update_frequency': 'Single Verified Snapshot',
    },
    'Chennai GCC 2023 SWD Survey + CFLOWS 2019 + FABDEM Terrain (Static Susceptibility)': {
        'dataset_date': datetime.date(2023, 6, 1),
        'temporal_start': datetime.date(2015, 12, 1),
        'temporal_end': datetime.date(2023, 6, 1),
        'update_frequency': 'Static GIS Baseline',
    },
    'TN SW GW Ground Water Quality Manual Half-Yearly (Chennai)': {
        'dataset_date': datetime.date(2023, 7, 13),
        'temporal_start': datetime.date(1972, 8, 1),
        'temporal_end': datetime.date(2023, 7, 13),
        'update_frequency': 'Half-Yearly (Manual)',
    },
    'CPCB NWMP Surface Water Quality Manual (Chennai, 2021-2025)': {
        'dataset_date': datetime.date(2021, 12, 3),
        'temporal_start': datetime.date(2021, 1, 6),
        'temporal_end': datetime.date(2021, 12, 3),
        'update_frequency': 'Periodic (Manual)',
    },
}


def backfill_temporal_metadata(apps, schema_editor):
    DatasetSource = apps.get_model('locations', 'DatasetSource')
    for ds in DatasetSource.objects.filter(is_mock=False):
        meta = TEMPORAL_METADATA_BACKFILL.get(ds.name)
        if meta:
            ds.dataset_date = meta['dataset_date']
            ds.temporal_start = meta['temporal_start']
            ds.temporal_end = meta['temporal_end']
            ds.update_frequency = meta['update_frequency']
            if ds.last_synced_at is None:
                ds.last_synced_at = ds.created_at
            ds.save(
                update_fields=[
                    'dataset_date',
                    'temporal_start',
                    'temporal_end',
                    'update_frequency',
                    'last_synced_at',
                ]
            )


class Migration(migrations.Migration):

    dependencies = [
        ('locations', '0002_location_idx_loc_city_mock_type_and_more'),
    ]

    operations = [
        migrations.AddField(
            model_name='datasetsource',
            name='last_synced_at',
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name='datasetsource',
            name='temporal_end',
            field=models.DateField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name='datasetsource',
            name='temporal_start',
            field=models.DateField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name='datasetsource',
            name='update_frequency',
            field=models.CharField(blank=True, default='', max_length=80),
        ),
        migrations.RunPython(backfill_temporal_metadata, migrations.RunPython.noop),
    ]
