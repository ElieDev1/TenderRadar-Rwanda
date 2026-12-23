from django.apps import AppConfig


class EngagementConfig(AppConfig):
    name = "apps.engagement"

    def ready(self):
        from . import receivers  # noqa: F401
