import io
import tempfile
import zipfile

from django.core.exceptions import ValidationError
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import IntegrityError, transaction
from django.test import SimpleTestCase, TestCase, override_settings

from apps.accounts.models import User
from apps.audit.models import AuditLog
from apps.opportunities.files import validate_document
from apps.opportunities.models import Opportunity
from apps.opportunities.services import change_status

from .factories import make_opportunity, make_organization

S = Opportunity.Status
ADMIN = "/admin/opportunities/opportunity"


class WorkflowTests(TestCase):
    def setUp(self):
        self.admin = User.objects.create_user("a@example.com", "x", full_name="A", role="admin")

    def draft(self, **extra):
        return make_opportunity(**{"status": "draft", "published_at": None} | extra)

    def test_publish_records_reviewer_and_audit(self):
        item = change_status(self.draft(), S.PUBLISHED, actor=self.admin)
        self.assertEqual((item.status, item.reviewed_by), ("published", self.admin))
        self.assertIsNotNone(item.published_at)
        entry = AuditLog.objects.get(action="opportunity.published")
        self.assertEqual(entry.metadata, {"previous": "draft"})

    def test_publish_refused_without_source_or_after_deadline(self):
        for extra in ({"source_url": ""}, {"deadline_days": -1}):
            with self.assertRaises(ValidationError):
                change_status(self.draft(**extra), S.PUBLISHED, actor=self.admin)
        item = self.draft(source_url="", is_organization_submission=True)
        change_status(item, S.PUBLISHED, actor=self.admin)

    def test_reject_needs_a_note(self):
        with self.assertRaises(ValidationError):
            change_status(self.draft(), S.REJECTED, actor=self.admin)
        change_status(self.draft(review_note="Duplicate"), S.REJECTED, actor=self.admin)

    def test_invalid_transition(self):
        with self.assertRaises(ValidationError):
            change_status(make_opportunity(), S.PENDING, actor=self.admin)

    def test_database_refuses_bad_rows(self):
        bad = [
            {"source_url": ""},
            {"published_at": None},
            {"value_min": 5, "value_max": 1, "currency": "RWF"},
            {"value_min": 5},
        ]
        for extra in bad:
            with self.assertRaises(IntegrityError, msg=extra), transaction.atomic():
                make_opportunity(**extra)


class AdminSiteTests(TestCase):
    """Uses an administrator who is not a superuser, the normal case."""

    def setUp(self):
        self.admin = User.objects.create_user("a@example.com", "x", full_name="A", role="admin")
        self.client.force_login(self.admin)
        folder = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        self.addCleanup(folder.cleanup)
        override = override_settings(MEDIA_ROOT=folder.name)
        override.enable()
        self.addCleanup(override.disable)

    def form(self, **extra):
        return {
            "title": "Supply of desks", "kind": "tender", "country": "RW",
            "organization": make_organization().pk, "description": "Desks for schools.",
            "open_to": ["company"], "deadline_at_0": "2099-01-15", "deadline_at_1": "10:00",
            "deadline_has_time": "on", "source_url": "https://example.com/n",
            "verification_status": "unverified",
            "attachments-TOTAL_FORMS": 0, "attachments-INITIAL_FORMS": 0,
        } | extra  # fmt: skip

    def test_pages_load(self):
        item = make_opportunity()
        for path in (
            f"{ADMIN}/",
            f"{ADMIN}/add/",
            f"{ADMIN}/{item.pk}/change/",
            f"{ADMIN}/?deadline_state=open",
            "/admin/opportunities/category/",
            "/admin/organizations/organization/add/",
            "/admin/contact/contactmessage/",
        ):
            self.assertEqual(self.client.get(path).status_code, 200, path)

    def test_create_with_attachment_and_publish_in_one_step(self):
        upload = SimpleUploadedFile("notice.pdf", b"%PDF-1.7")
        data = self.form(**{"attachments-TOTAL_FORMS": 1, "attachments-0-file": upload})
        response = self.client.post(f"{ADMIN}/add/", data | {"_status_published": "x"})
        self.assertEqual(response.status_code, 302)
        item = Opportunity.objects.get()
        self.assertEqual((item.status, item.created_by), ("published", self.admin))
        self.assertEqual(item.open_to, ["company"])
        self.assertEqual(item.deadline_at.isoformat(), "2099-01-15T08:00:00+00:00")
        self.assertEqual(item.attachments.get().original_name, "notice.pdf")

    def test_failed_publish_keeps_the_draft_and_explains(self):
        data = self.form(source_url="") | {"_status_published": "x"}
        response = self.client.post(f"{ADMIN}/add/", data, follow=True)
        self.assertContains(response, "the status did not change")
        self.assertEqual(Opportunity.objects.get().status, "draft")

    def test_published_notice_cannot_lose_its_source(self):
        item = make_opportunity()
        response = self.client.post(f"{ADMIN}/{item.pk}/change/", self.form(source_url=""))
        self.assertContains(response, "must keep its source")

    def test_disguised_upload_is_refused(self):
        upload = SimpleUploadedFile("notice.pdf", b"<script>alert(1)</script>")
        data = self.form(**{"attachments-TOTAL_FORMS": 1, "attachments-0-file": upload})
        self.assertContains(self.client.post(f"{ADMIN}/add/", data), "does not match its name")
        self.assertFalse(Opportunity.objects.exists())

    def test_bulk_publish_reports_each_failure(self):
        good = make_opportunity(status="draft")
        bad = make_opportunity(status="draft", source_url="", title="No source")
        data = {"action": "set_published", "_selected_action": [good.pk, bad.pk]}
        response = self.client.post(f"{ADMIN}/", data, follow=True)
        self.assertContains(response, "No source: Add the original notice URL")
        good.refresh_from_db()
        bad.refresh_from_db()
        self.assertEqual((good.status, bad.status), ("published", "draft"))

    def test_ordinary_users_are_kept_out(self):
        self.client.force_login(User.objects.create_user("u@example.com", "x", full_name="U"))
        self.assertEqual(self.client.get(f"{ADMIN}/").status_code, 302)

    def test_non_superuser_admin_cannot_manage_users(self):
        self.assertEqual(self.client.get("/admin/accounts/user/").status_code, 403)


class DocumentValidationTests(SimpleTestCase):
    def office_file(self, member):
        buffer = io.BytesIO()
        with zipfile.ZipFile(buffer, "w") as archive:
            archive.writestr(member, "<xml/>")
        return buffer.getvalue()

    def check(self, name, content):
        validate_document(SimpleUploadedFile(name, content))

    def test_accepts_supported_types(self):
        self.check("a.PDF", b"%PDF-1.4")
        self.check("a.docx", self.office_file("word/document.xml"))
        self.check("a.xlsx", self.office_file("xl/workbook.xml"))

    def test_rejects_the_rest(self):
        for name, content in [
            ("a.exe", b"MZ"), ("a.html", b"<html>"), ("a", b"%PDF-1.4"), ("a.pdf", b"PK\x03\x04"),
            ("a.docx", self.office_file("xl/workbook.xml")), ("a.docx", b"PK\x03\x04broken"),
        ]:  # fmt: skip
            with self.assertRaises(ValidationError, msg=name):
                self.check(name, content)

    @override_settings(MAX_UPLOAD_BYTES=5)
    def test_rejects_large_files(self):
        with self.assertRaises(ValidationError):
            self.check("a.pdf", b"%PDF-1.4")
