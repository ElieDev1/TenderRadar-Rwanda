import tempfile
from datetime import timedelta

from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from django.utils import timezone

from apps.accounts.models import User
from apps.opportunities.models import OpportunityAttachment

from .factories import make_opportunity, make_organization

URL = "/api/v1/opportunities"


class ApiTestCase(TestCase):
    def setUp(self):
        cache.clear()

    def titles(self, **params):
        response = self.client.get(URL, params)
        self.assertEqual(response.status_code, 200, response.content)
        return [item["title"] for item in response.json()["results"]]


class VisibilityTests(ApiTestCase):
    def test_only_published_and_open_are_listed(self):
        make_opportunity(title="open")
        make_opportunity(title="no deadline", deadline_days=None)
        make_opportunity(title="closed", deadline_days=-1)
        for status in ("draft", "pending", "rejected", "archived", "expired"):
            make_opportunity(title=status, status=status)
        self.assertCountEqual(self.titles(), ["open", "no deadline"])
        self.assertCountEqual(
            self.titles(include_closed="true"), ["open", "no deadline", "closed", "expired"]
        )

    def test_detail_visibility(self):
        for status, code in {
            "published": 200,
            "expired": 200,
            "draft": 404,
            "pending": 404,
            "rejected": 404,
            "archived": 404,
        }.items():
            slug = make_opportunity(status=status).slug
            self.assertEqual(self.client.get(f"{URL}/{slug}").status_code, code, status)

    def test_detail_marks_closed_and_hides_internal_fields(self):
        item = make_opportunity(deadline_days=-1, review_note="internal remark")
        response = self.client.get(f"{URL}/{item.slug}")
        self.assertFalse(response.json()["is_open"])
        self.assertNotIn("internal remark", response.content.decode())
        self.assertNotIn("review", " ".join(response.json()))


class FilterTests(ApiTestCase):
    @classmethod
    def setUpTestData(cls):
        ngo = make_organization(name="Lake Trust", organization_type="ngo")
        gov = make_organization(name="City Works", organization_type="government")
        make_opportunity(title="NGO job", kind="job", organization=ngo, open_to=["individual"])
        make_opportunity(
            title="NGO construction tender",
            category="construction",
            organization=ngo,
            open_to=["company"],
            scope="international",
            deadline_days=5,
        )
        make_opportunity(
            title="Government IT scholarship", kind="scholarship", category="it",
            organization=gov, open_to=["student", "individual"], verification_status="verified",
            country="KE", published_at=timezone.now() - timedelta(days=20),
        )  # fmt: skip

    def test_kind_category_and_organization_type_are_independent(self):
        cases = [
            ({"kind": "job"}, {"NGO job"}),
            ({"organization_type": "ngo"}, {"NGO job", "NGO construction tender"}),
            ({"kind": "job", "organization_type": "ngo"}, {"NGO job"}),
            ({"kind": "job", "organization_type": "government"}, set()),
            ({"category": "construction"}, {"NGO construction tender"}),
            ({"kind": ["job", "scholarship"]}, {"NGO job", "Government IT scholarship"}),
        ]
        for params, expected in cases:
            self.assertEqual(set(self.titles(**params)), expected, params)

    def test_other_filters(self):
        cases = [
            ({"open_to": "individual"}, {"NGO job", "Government IT scholarship"}),
            ({"scope": "international"}, {"NGO construction tender"}),
            ({"country": "KE"}, {"Government IT scholarship"}),
            ({"verified": "true"}, {"Government IT scholarship"}),
            ({"closing_within": "7"}, {"NGO construction tender"}),
            ({"published_within": "7"}, {"NGO job", "NGO construction tender"}),
        ]
        for params, expected in cases:
            self.assertEqual(set(self.titles(**params)), expected, params)

    def test_invalid_filter_is_a_400(self):
        for params in (
            {"kind": "lottery"},
            {"country": "rwanda"},
            {"closing_within": "x"},
            {"ordering": "password"},
        ):
            self.assertEqual(self.client.get(URL, params).status_code, 400, params)

    def test_filter_options_count_open_only(self):
        make_opportunity(kind="job", deadline_days=-1)
        data = self.client.get("/api/v1/opportunity-filters").json()
        counts = {kind["value"]: kind["count"] for kind in data["kinds"]}
        self.assertEqual((counts["job"], counts["tender"], counts["grant"]), (1, 1, 0))
        self.assertEqual(data["countries"], ["KE", "RW"])


class SearchTests(ApiTestCase):
    def test_search_uses_word_forms_ranks_titles_first_and_matches_organization(self):
        make_opportunity(title="Office furniture", description="Includes road signs.")
        make_opportunity(title="Construction of rural roads")
        make_opportunity(title="Unrelated", organization=make_organization(name="Road Agency"))
        make_opportunity(title="Something else")
        found = self.titles(q="road")
        self.assertEqual(found[0], "Construction of rural roads")
        self.assertEqual(
            set(found), {"Construction of rural roads", "Office furniture", "Unrelated"}
        )

    def test_odd_search_input_is_safe(self):
        for text in ("'", '"unclosed', "a & | !", "%", "-", "\\", "x" * 200):
            self.titles(q=text)

    def test_deadline_ordering_puts_missing_deadlines_last(self):
        make_opportunity(title="none", deadline_days=None)
        make_opportunity(title="late", deadline_days=9)
        make_opportunity(title="soon", deadline_days=2)
        self.assertEqual(self.titles(ordering="deadline"), ["soon", "late", "none"])


class ListPerformanceTests(ApiTestCase):
    def test_pagination_and_constant_query_count(self):
        for _ in range(25):
            make_opportunity(category="it")
        with self.assertNumQueries(2):
            data = self.client.get(URL).json()
        self.assertEqual((data["count"], len(data["results"])), (25, 20))
        self.assertEqual(len(self.client.get(URL, {"page": 2}).json()["results"]), 5)
        self.assertEqual(self.client.get(URL, {"page": 9}).status_code, 404)

    @override_settings(FRONTEND_API_KEY="shared-key")
    def test_only_the_frontend_server_skips_the_visitor_limit(self):
        from unittest import mock

        with mock.patch("apps.common.throttling.PublicRateThrottle.rate", "1/min", create=True):
            codes = [
                self.client.get(URL, headers={"X-Frontend-Key": key}).status_code
                for key in ("wrong", "wrong", "shared-key", "shared-key", "")
            ]
        self.assertEqual(codes, [200, 429, 200, 200, 429])


class AttachmentTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        folder = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        self.addCleanup(folder.cleanup)
        override = override_settings(MEDIA_ROOT=folder.name)
        override.enable()
        self.addCleanup(override.disable)

    def attach(self, opportunity):
        file = SimpleUploadedFile("Terms of reference.pdf", b"%PDF-1.7 test")
        return OpportunityAttachment.objects.create(opportunity=opportunity, file=file)

    def fetch(self, attachment):
        return self.client.get(f"{URL}/{attachment.opportunity.slug}/attachments/{attachment.pk}")

    def test_public_download(self):
        attachment = self.attach(make_opportunity())
        self.assertEqual(attachment.original_name, "Terms of reference.pdf")
        self.assertNotIn("Terms", attachment.file.name)
        response = self.fetch(attachment)
        self.assertEqual(b"".join(response.streaming_content), b"%PDF-1.7 test")
        self.assertIn("attachment;", response["Content-Disposition"])

    def test_draft_files_are_for_administrators_only(self):
        attachment = self.attach(make_opportunity(status="draft"))
        self.assertEqual(self.fetch(attachment).status_code, 404)
        self.client.force_login(User.objects.create_user("u@example.com", "x", full_name="U"))
        self.assertEqual(self.fetch(attachment).status_code, 404)
        self.client.force_login(
            User.objects.create_user("a@example.com", "x", full_name="A", role="admin")
        )
        response = self.fetch(attachment)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(b"".join(response.streaming_content), b"%PDF-1.7 test")

    def test_file_must_belong_to_the_opportunity_in_the_url(self):
        hidden = self.attach(make_opportunity(status="draft"))
        public = make_opportunity()
        self.assertEqual(
            self.client.get(f"{URL}/{public.slug}/attachments/{hidden.pk}").status_code, 404
        )
