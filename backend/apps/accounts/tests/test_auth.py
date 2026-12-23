import re
from unittest import mock

from django.core import mail
from django.core.cache import cache
from django.db import IntegrityError, transaction
from django.test import TestCase
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.accounts.tokens import make_reset_params, make_verification_token
from apps.audit.models import AuditLog

API = "/api/v1/auth"
PASSWORD = "umuganda-kigali-42"
OTHER_PASSWORD = "different-lake-kivu-7"


class AuthTestCase(TestCase):
    def setUp(self):
        cache.clear()  # Throttle counters.
        self.client = APIClient()

    def post(self, path, data=None, client=None):
        with self.captureOnCommitCallbacks(execute=True):
            return (client or self.client).post(f"{API}/{path}", data or {}, format="json")

    def make_user(self, email="aline@example.com", verified=True, **extra):
        user = User.objects.create_user(email, PASSWORD, full_name="Aline U", **extra)
        if verified:
            User.objects.filter(pk=user.pk).update(email_verified_at=user.created_at)
            user.refresh_from_db()
        return user

    def register(self, **overrides):
        data = {"email": "aline@example.com", "full_name": "Aline U", "password": PASSWORD}
        return self.post("register", data | overrides)

    def login(self, email="aline@example.com", password=PASSWORD, client=None):
        return self.post("login", {"email": email, "password": password}, client)


class RegistrationTests(AuthTestCase):
    def test_register_verify_login(self):
        self.assertEqual(self.register(email="Aline@Example.com").status_code, 202)
        user = User.objects.get()
        self.assertEqual((user.email, user.role), ("aline@example.com", "user"))
        self.assertEqual(self.login().json()["error"]["code"], "email_not_verified")

        token = re.search(r"token=(\S+)", mail.outbox[0].body)[1].replace("%3A", ":")
        self.assertEqual(self.post("verify-email", {"token": token}).status_code, 204)
        response = self.login(email="ALINE@example.com")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.client.get(f"{API}/me").json()["email"], "aline@example.com")
        self.assertEqual(
            set(AuditLog.objects.values_list("action", flat=True)),
            {"user.registered", "user.email_verified"},
        )

    def test_admin_role_cannot_be_self_assigned(self):
        self.assertEqual(self.register(role="admin").status_code, 400)
        self.assertFalse(User.objects.exists())

    def test_organization_role_can_be_chosen(self):
        self.register(role="organization")
        self.assertEqual(User.objects.get().role, "organization")

    def test_weak_password_is_a_field_error(self):
        error = self.register(password="password").json()["error"]
        self.assertEqual(error["code"], "validation_error")
        self.assertIn("password", error["fields"])

    def test_existing_account_gets_identical_response_and_is_untouched(self):
        fresh = self.register(email="new@example.com")
        user = self.make_user()
        mail.outbox.clear()
        taken = self.register(password=OTHER_PASSWORD, full_name="Mallory")
        self.assertEqual((taken.status_code, taken.content), (fresh.status_code, fresh.content))
        user.refresh_from_db()
        self.assertTrue(user.check_password(PASSWORD))
        self.assertEqual(user.full_name, "Aline U")
        self.assertIn("already have an account", mail.outbox[0].subject)

    def test_reregistering_unverified_address_replaces_password_and_kills_old_link(self):
        user = self.make_user(verified=False)
        old_token = make_verification_token(user)
        self.register(password=OTHER_PASSWORD)
        user.refresh_from_db()
        self.assertTrue(user.check_password(OTHER_PASSWORD))
        response = self.post("verify-email", {"token": old_token})
        self.assertEqual(response.json()["error"]["code"], "invalid_link")

    def test_registration_never_alters_an_unverified_admin(self):
        user = self.make_user(verified=False, role="admin")
        self.register(password=OTHER_PASSWORD)
        user.refresh_from_db()
        self.assertEqual(user.role, "admin")
        self.assertTrue(user.check_password(PASSWORD))

    def test_verification_token_rejected_when_tampered_or_expired(self):
        token = make_verification_token(self.make_user(verified=False))
        self.assertEqual(self.post("verify-email", {"token": token + "x"}).status_code, 400)
        with self.settings(EMAIL_VERIFICATION_TIMEOUT=-1):
            self.assertEqual(self.post("verify-email", {"token": token}).status_code, 400)

    def test_resend_does_not_reveal_accounts(self):
        self.make_user(verified=False)
        known = self.post("verify-email/resend", {"email": "aline@example.com"})
        unknown = self.post("verify-email/resend", {"email": "nobody@example.com"})
        self.assertEqual((known.status_code, known.content), (unknown.status_code, unknown.content))
        self.assertEqual(len(mail.outbox), 1)


class SessionTests(AuthTestCase):
    def test_wrong_password_and_unknown_email_look_the_same(self):
        self.make_user()
        wrong = self.login(password="nope-nope-nope")
        unknown = self.login(email="nobody@example.com")
        self.assertEqual(wrong.status_code, 400)
        self.assertEqual(wrong.json(), unknown.json())

    def test_inactive_user_cannot_log_in(self):
        self.make_user(is_active=False)
        self.assertEqual(self.login().json()["error"]["code"], "invalid_credentials")

    def test_logout_ends_session(self):
        self.make_user()
        self.login()
        self.assertEqual(self.post("logout").status_code, 204)
        self.assertEqual(self.client.get(f"{API}/me").status_code, 401)

    def test_login_requires_csrf_token_even_when_logged_out(self):
        self.make_user()
        client = APIClient(enforce_csrf_checks=True)
        self.assertEqual(self.login(client=client).status_code, 403)
        client.get(f"{API}/csrf")
        client.credentials(HTTP_X_CSRFTOKEN=client.cookies["tr_csrf"].value)
        self.assertEqual(self.login(client=client).status_code, 200)

    def test_login_is_rate_limited_per_account(self):
        self.make_user()
        rate = {"login_account": (2, 3600), "auth_ip": (1000, 60)}
        with mock.patch(
            "rest_framework.throttling.SimpleRateThrottle.parse_rate",
            autospec=True,
            side_effect=lambda throttle, _rate: rate[throttle.scope],
        ):
            codes = [
                self.client.post(
                    f"{API}/login",
                    {"email": "aline@example.com", "password": "wrong"},
                    format="json",
                    HTTP_X_FORWARDED_FOR=f"10.0.0.{n}",
                ).status_code
                for n in range(3)
            ]
        self.assertEqual(codes, [400, 400, 429])

    def test_me_cannot_change_role_or_email(self):
        user = self.make_user()
        self.login()
        self.client.patch(
            f"{API}/me",
            {"full_name": "Aline Uwase", "role": "admin", "email": "x@example.com"},
            format="json",
        )
        user.refresh_from_db()
        self.assertEqual(
            (user.full_name, user.role, user.email), ("Aline Uwase", "user", "aline@example.com")
        )

    def test_non_object_body_is_a_clean_400(self):
        for path in ("login", "register", "password/reset"):
            response = self.client.post(f"{API}/{path}", [1], format="json")
            self.assertEqual(response.status_code, 400, path)
            self.assertIn("error", response.json())


class PasswordTests(AuthTestCase):
    def test_reset_flow_is_single_use_and_ends_sessions(self):
        user = self.make_user(verified=False)
        logged_in = APIClient()
        logged_in.force_login(user)
        self.post("password/reset", {"email": user.email})
        self.assertIn("/reset-password?uid=", mail.outbox[0].body)

        uid, token = make_reset_params(user)
        data = {"uid": uid, "token": token, "password": OTHER_PASSWORD}
        self.assertEqual(self.post("password/reset/confirm", data).status_code, 204)
        self.assertEqual(logged_in.get(f"{API}/me").status_code, 401)
        self.assertEqual(self.login(password=OTHER_PASSWORD).status_code, 200)
        self.assertEqual(self.post("password/reset/confirm", data).status_code, 400)
        self.assertIn("was changed", mail.outbox[-1].subject)

    def test_reset_for_unknown_email_sends_nothing(self):
        response = self.post("password/reset", {"email": "nobody@example.com"})
        self.assertEqual(response.status_code, 202)
        self.assertEqual(mail.outbox, [])

    def test_reset_confirm_rejects_malformed_uid(self):
        for uid in ("!!", "____", "OTk5OTk5OTk5OTk5OTk5OTk5OTk5OTk5"):
            data = {"uid": uid, "token": "x-y", "password": OTHER_PASSWORD}
            self.assertEqual(self.post("password/reset/confirm", data).status_code, 400, uid)

    def test_change_keeps_this_session_and_ends_others(self):
        user = self.make_user()
        self.login()
        other = APIClient()
        other.force_login(user)
        bad = self.post(
            "password/change", {"current_password": "wrong", "new_password": OTHER_PASSWORD}
        )
        self.assertIn("current_password", bad.json()["error"]["fields"])
        good = self.post(
            "password/change", {"current_password": PASSWORD, "new_password": OTHER_PASSWORD}
        )
        self.assertEqual(good.status_code, 204)
        self.assertEqual(self.client.get(f"{API}/me").status_code, 200)
        self.assertEqual(other.get(f"{API}/me").status_code, 401)


class ModelAndAdminTests(AuthTestCase):
    def test_email_is_unique_regardless_of_case_in_the_database(self):
        self.make_user()
        with self.assertRaises(IntegrityError), transaction.atomic():
            User.objects.bulk_create([User(email="ALINE@example.com", full_name="x")])

    def test_admin_site_follows_role(self):
        self.client.force_login(self.make_user())
        self.assertEqual(self.client.get("/admin/").status_code, 302)
        boss = User.objects.create_superuser("boss@example.com", PASSWORD, full_name="Boss")
        self.client.force_login(boss)
        for path in (
            "",
            "accounts/user/",
            "accounts/user/add/",
            f"accounts/user/{boss.pk}/change/",
            "audit/auditlog/",
        ):
            self.assertEqual(self.client.get(f"/admin/{path}").status_code, 200, path)

    def test_role_change_in_admin_is_audited(self):
        target = self.make_user()
        self.client.force_login(
            User.objects.create_superuser("boss@example.com", PASSWORD, full_name="Boss")
        )
        response = self.client.post(
            f"/admin/accounts/user/{target.pk}/change/",
            {
                "email": target.email,
                "full_name": target.full_name,
                "role": "admin",
                "is_active": "on",
                "email_verified_at_0": "2026-01-01",
                "email_verified_at_1": "10:00:00",
            },
        )
        self.assertEqual(response.status_code, 302)
        entry = AuditLog.objects.get(action="admin.user_updated")
        self.assertEqual(entry.metadata["access"], {"role": "admin"})
        self.assertEqual(entry.actor.email, "boss@example.com")

    def test_health(self):
        self.assertEqual(self.client.get("/api/v1/health").json(), {"status": "ok"})
