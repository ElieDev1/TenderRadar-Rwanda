from django.core.management.base import BaseCommand

from apps.engagement.tasks import send_alerts, send_deadline_reminders


class Command(BaseCommand):
    help = "Send due deadline reminders and alerts now. For development without Celery beat."

    def handle(self, *args, **options):
        send_deadline_reminders()
        send_alerts()
