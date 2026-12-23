"""Helpers shared by tests."""

import tempfile

from django.core.cache import cache
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from apps.accounts.models import User

API = "/api/v1"


class ApiCase(TestCase):
    """JSON client, clean rate limits and a temporary folder for uploads."""

    def setUp(self):
        cache.clear()
        self.client = APIClient()
        folder = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        self.addCleanup(folder.cleanup)
        override = override_settings(MEDIA_ROOT=folder.name)
        override.enable()
        self.addCleanup(override.disable)

    def user(self, name, **extra):
        return User.objects.create_user(
            f"{name}@example.com",
            "a-long-password",
            full_name=name.title(),
            email_verified_at="2026-01-01T00:00:00Z",
            **extra,
        )

    def as_user(self, user):
        self.client.force_authenticate(user)
        return self

    def call(self, method, path, data=None, expect=None, **extra):
        extra.setdefault("format", "json")
        with self.captureOnCommitCallbacks(execute=True):
            response = getattr(self.client, method)(f"{API}{path}", data, **extra)
        if expect is not None:
            detail = "" if response.streaming else response.content[:500]
            self.assertEqual(response.status_code, expect, detail)
        return response
