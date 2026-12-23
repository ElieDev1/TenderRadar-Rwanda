from django.core.cache import cache
from django.test import TestCase

from apps.contact.models import ContactMessage


class ContactTests(TestCase):
    def setUp(self):
        cache.clear()

    def send(self, **extra):
        data = {"name": "Aline", "email": "aline@example.com", "message": "Hello"} | extra
        return self.client.post("/api/v1/contact", data, content_type="application/json")

    def test_message_is_stored(self):
        self.assertEqual(self.send(is_handled=True).status_code, 201)
        self.assertFalse(ContactMessage.objects.get().is_handled)

    def test_invalid_message(self):
        self.assertIn("email", self.send(email="x").json()["error"]["fields"])
        self.assertEqual(self.send(message="x" * 5001).status_code, 400)

    def test_rate_limit(self):
        self.assertEqual([self.send().status_code for _ in range(6)], [201] * 5 + [429])
