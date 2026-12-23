from datetime import timedelta
from unittest import mock

from django.utils import timezone

from apps.accounts.entitlements import Limits
from apps.accounts.models import User
from apps.common.testing import ApiCase
from apps.engagement.models import OpportunityAlert
from apps.opportunities.models import Opportunity
from apps.opportunities.tests.factories import make_opportunity

LIMITS = "apps.engagement.views.limits_for"


class PersonalTests(ApiCase):
    def setUp(self):
        super().setUp()
        self.aline = self.user("aline")
        self.as_user(self.aline)

    def results(self, path):
        return [item["title"] for item in self.call("get", path, expect=200).json()["results"]]

    def test_everything_personal_needs_login(self):
        self.client.force_authenticate(None)
        for path in ("dashboard", "saved", "saved/x", "alerts", "alerts/1", "notifications",
                     "notifications/read", "preferences", "export", "organizations",
                     "organizations/x"):  # fmt: skip
            self.call("get", f"/me/{path}", expect=401)

    def test_save_is_repeatable_and_private(self):
        item = make_opportunity(title="Saved one")
        for _ in range(2):
            self.call("put", f"/me/saved/{item.slug}", expect=204)
        self.assertEqual(self.results("/me/saved"), ["Saved one"])
        self.assertTrue(self.call("get", f"/me/saved/{item.slug}").json()["saved"])
        self.as_user(self.user("eric"))
        self.assertEqual(self.results("/me/saved"), [])
        self.call("delete", f"/me/saved/{item.slug}", expect=204)
        self.assertEqual(self.aline.saved.count(), 1)

    def test_hidden_opportunities_cannot_be_saved_or_viewed_and_disappear(self):
        draft = make_opportunity(status="draft")
        self.call("put", f"/me/saved/{draft.slug}", expect=404)
        self.call("post", f"/me/viewed/{draft.slug}", expect=404)
        item = make_opportunity()
        self.call("put", f"/me/saved/{item.slug}", expect=204)
        Opportunity.objects.filter(pk=item.pk).update(status="archived")
        self.assertEqual(self.results("/me/saved"), [])
        self.assertEqual(self.call("get", "/me/dashboard").json()["counts"]["saved"], 0)

    def test_limits_come_from_entitlements(self):
        first, second = make_opportunity(), make_opportunity()
        with mock.patch(LIMITS, return_value=Limits(saved_opportunities=1, alerts=1)):
            self.call("put", f"/me/saved/{first.slug}", expect=204)
            self.call("put", f"/me/saved/{first.slug}", expect=204)
            self.call("put", f"/me/saved/{second.slug}", expect=400)
            alert = {"name": "A", "filters": {"kind": "job"}}
            self.call("post", "/me/alerts", alert, expect=201)
            self.call("post", "/me/alerts", alert, expect=400)

    def test_alert_filters_are_validated_and_cleaned(self):
        for filters in ({}, [], {"page": "2"}, {"kind": "lottery"}, {"q": ""}, {"country": "x"}):
            self.call("post", "/me/alerts", {"name": "A", "filters": filters}, expect=400)
        filters = {"kind": "job", "category": "it", "page": "3", "ordering": "x", "q": ""}
        data = self.call("post", "/me/alerts", {"name": "A", "filters": filters}, expect=201)
        self.assertEqual(data.json()["filters"], {"kind": ["job"], "category": "it"})

    def test_other_peoples_alerts_are_out_of_reach(self):
        alert = OpportunityAlert.objects.create(
            user=self.user("eric"), name="His", filters={"q": "x"}, last_checked_at=timezone.now()
        )
        for method in ("get", "patch", "delete"):
            self.call(method, f"/me/alerts/{alert.pk}", {}, expect=404)

    def test_resuming_an_alert_skips_what_was_missed(self):
        old = timezone.now() - timedelta(days=30)
        alert = OpportunityAlert.objects.create(
            user=self.aline, name="A", filters={"q": "x"}, is_active=False, last_checked_at=old
        )
        self.call("patch", f"/me/alerts/{alert.pk}", {"is_active": True}, expect=200)
        alert.refresh_from_db()
        self.assertGreater(alert.last_checked_at, old + timedelta(days=29))

    def test_recommendations_follow_interests(self):
        make_opportunity(title="IT job for people", kind="job", category="it",
                         open_to=["individual"])  # fmt: skip
        make_opportunity(title="Any job", kind="job")
        make_opportunity(title="Job for companies", kind="job", open_to=["company"])
        make_opportunity(title="Grant", kind="grant")
        make_opportunity(title="Closed job", kind="job", deadline_days=-1)
        self.assertFalse(self.call("get", "/me/dashboard").json()["has_interests"])
        self.assertEqual(self.call("get", "/me/dashboard").json()["recommended"], [])
        self.call(
            "patch", "/me/preferences",
            {"kinds": ["job"], "categories": ["it"], "applicant_type": "individual"}, expect=200,
        )  # fmt: skip
        data = self.call("get", "/me/dashboard").json()
        self.assertEqual(
            [item["title"] for item in data["recommended"]], ["IT job for people", "Any job"]
        )

    def test_dashboard_lists(self):
        soon, later = (
            make_opportunity(title="soon", deadline_days=3),
            make_opportunity(title="later", deadline_days=60),
        )
        for item in (later, soon):
            self.call("put", f"/me/saved/{item.slug}", expect=204)
            self.call("post", f"/me/viewed/{item.slug}", expect=204)
        self.call("post", f"/me/viewed/{later.slug}", expect=204)
        data = self.call("get", "/me/dashboard").json()
        self.assertEqual([item["title"] for item in data["deadlines"]], ["soon"])
        self.assertEqual([i["title"] for i in data["recently_viewed"]], ["later", "soon"])
        self.assertEqual(data["counts"]["saved"], 2)
        self.assertEqual(data["counts"]["closing_soon"], 1)

    def test_invalid_preferences(self):
        for data in ({"kinds": ["x"]}, {"categories": ["nope"]}, {"notify_matches": "sms"},
                     {"country": "rwanda"}):  # fmt: skip
            self.call("patch", "/me/preferences", data, expect=400)

    def test_export_contains_own_data_only(self):
        item = make_opportunity(title="Mine")
        self.call("put", f"/me/saved/{item.slug}")
        self.user("eric")
        text = self.call("get", "/me/export", expect=200).content.decode()
        self.assertIn("Mine", text)
        self.assertIn("aline@example.com", text)
        self.assertNotIn("eric", text)
        self.assertNotIn("pbkdf2", text)


class DeleteAccountTests(ApiCase):
    path = "/auth/delete-account"

    def test_needs_password_then_erases(self):
        aline = self.user("aline")
        self.client.force_login(aline)
        item = make_opportunity()
        self.call("put", f"/me/saved/{item.slug}", expect=204)
        self.call("post", self.path, {"current_password": "wrong"}, expect=400)
        self.call("post", self.path, {"current_password": "a-long-password"}, expect=204)
        self.assertFalse(User.objects.exists())
        self.assertTrue(Opportunity.objects.exists())
        self.call("get", "/auth/me", expect=401)

    def test_administrator_cannot_delete_self(self):
        self.as_user(self.user("boss", role="admin"))
        self.call("post", self.path, {"current_password": "a-long-password"}, expect=400)
