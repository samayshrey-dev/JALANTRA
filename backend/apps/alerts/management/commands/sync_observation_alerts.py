from django.core.management.base import BaseCommand
from apps.alerts.views import sync_verified_observation_alerts


class Command(BaseCommand):
    help = 'Create idempotent BIS IS 10500 screening alerts strictly from verified PostGIS observations.'

    def add_arguments(self, parser):
        parser.add_argument('--city', default='Chennai')

    def handle(self, *args, **options):
        created = sync_verified_observation_alerts(city=options['city'])
        self.stdout.write(
            self.style.SUCCESS(
                f"Synced observation alerts for {options['city']}: {created} new verified alert(s) created."
            )
        )
