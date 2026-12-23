import os

from django.conf import settings
from django.core import mail
from django.core.exceptions import ValidationError
from django.core.files.uploadedfile import SimpleUploadedFile

from apps.common.testing import ApiCase
from apps.engagement.models import Notification
from apps.opportunities.models import Opportunity
from apps.opportunities.services import change_status
from apps.opportunities.tests.factories import make_opportunity, make_organization
from apps.organizations.models import Organization, OrganizationMember

PROFILE = {"name": "Kivu Builders", "organization_type": "private_company", "country": "RW"}
NOTICE = {"title": "Supply of cement", "kind": "tender", "country": "RW",
          "description": "500 bags.", "open_to": ["company"], "category": "construction",
          "deadline_at": "2099-01-15T10:00:00+02:00"}  # fmt: skip


class OrganizationCase(ApiCase):
    def setUp(self):
        super().setUp()
        self.owner, self.editor, self.outsider = map(self.user, ("owner", "editor", "outsider"))
        self.as_user(self.owner)
        self.org = Organization.objects.get(
            slug=self.call("post", "/me/organizations", PROFILE, expect=201).json()["slug"]
        )
        OrganizationMember.objects.create(organization=self.org, user=self.editor, role="editor")
        self.base = f"/me/organizations/{self.org.slug}"


class ProfileTests(OrganizationCase):
    def test_creator_becomes_owner_and_verification_cannot_be_claimed(self):
        self.owner.refresh_from_db()
        self.assertEqual(self.owner.role, "organization")
        self.assertTrue(self.org.members.get(user=self.owner).is_owner)
        data = PROFILE | {"name": "Other", "verification_status": "verified"}
        self.call("post", "/me/organizations", data, expect=201)
        self.assertEqual(Organization.objects.get(name="Other").verification_status, "unverified")

    def test_duplicate_name_is_a_field_error(self):
        self.as_user(self.outsider)
        error = self.call("post", "/me/organizations", PROFILE, expect=400).json()["error"]
        self.assertIn("name", error["fields"])

    def test_owner_edits_profile_but_not_identity(self):
        changes = {"description": "We build.", "name": "Government of Rwanda",
                   "organization_type": "government",
                   "verification_status": "verified"}  # fmt: skip
        self.call("patch", self.base, changes, expect=200)
        self.org.refresh_from_db()
        self.assertEqual(
            (self.org.description, self.org.name, self.org.organization_type,
             self.org.verification_status),
            ("We build.", "Kivu Builders", "private_company", "unverified"),
        )  # fmt: skip

    def test_public_profile_appears_only_with_a_listing_or_verification(self):
        self.client.force_authenticate(None)
        public = f"/organizations/{self.org.slug}"
        self.call("get", public, expect=404)
        item = make_opportunity(organization=self.org)
        data = self.call("get", public, expect=200).json()
        self.assertEqual((data["open_count"], data["is_verified"]), (1, False))
        self.assertEqual(self.call("get", "/organizations").json()["count"], 1)
        item.delete()
        make_organization(name="Trusted", verification_status="verified")
        names = [o["name"] for o in self.call("get", "/organizations").json()["results"]]
        self.assertEqual(names, ["Trusted"])


class PermissionTests(OrganizationCase):
    def test_outsiders_get_404_everywhere(self):
        self.as_user(self.outsider)
        for method, path in [
            ("get", ""), ("patch", ""), ("get", "/people"), ("post", "/invitations"),
            ("get", "/opportunities"), ("post", "/opportunities"), ("get", "/opportunities/x"),
            ("post", "/opportunities/x/submit"), ("delete", "/people/1"),
        ]:  # fmt: skip
            self.call(method, self.base + path, {}, expect=404)

    def test_editor_manages_opportunities_only(self):
        self.as_user(self.editor)
        self.call("post", f"{self.base}/opportunities", NOTICE, expect=201)
        owner = self.org.members.get(user=self.owner)
        me = self.org.members.get(user=self.editor)
        self.call("patch", self.base, {"description": "x"}, expect=403)
        self.call("post", f"{self.base}/invitations", {"email": "x@example.com"}, expect=403)
        self.call("patch", f"{self.base}/people/{me.pk}", {"role": "owner"}, expect=403)
        self.call("delete", f"{self.base}/people/{owner.pk}", expect=403)
        self.assertNotIn("invitations", self.call("get", f"{self.base}/people").json())
        self.call("delete", f"{self.base}/people/{me.pk}", expect=204)  # Leaving is allowed.
        self.call("get", self.base, expect=404)

    def test_last_owner_must_stay(self):
        me = self.org.members.get(user=self.owner)
        self.call("delete", f"{self.base}/people/{me.pk}", expect=400)
        self.call("patch", f"{self.base}/people/{me.pk}", {"role": "editor"}, expect=400)
        self.call(
            "post", "/auth/delete-account", {"current_password": "a-long-password"}, expect=400
        )
        colleague = self.org.members.get(user=self.editor)
        self.call("patch", f"{self.base}/people/{colleague.pk}", {"role": "owner"}, expect=204)
        self.call("delete", f"{self.base}/people/{me.pk}", expect=204)

    def test_members_of_another_organization_are_out_of_reach(self):
        other = OrganizationMember.objects.create(
            organization=make_organization(), user=self.outsider, role="owner"
        )
        self.call("delete", f"{self.base}/people/{other.pk}", expect=404)

    def test_invitation_can_only_be_used_by_the_invited_address(self):
        self.call("post", f"{self.base}/invitations", {"email": "Outsider@example.com"}, expect=201)
        self.assertEqual(mail.outbox[-1].to, ["outsider@example.com"])
        pk = self.org.invitations.get().pk
        self.as_user(self.user("thief")).call("post", f"/me/invitations/{pk}", expect=404)
        self.as_user(self.outsider)
        pending = self.call("get", "/me/organizations").json()["invitations"]
        self.assertEqual(pending[0]["organization_name"], "Kivu Builders")
        self.call("post", f"/me/invitations/{pk}", expect=200)
        self.assertEqual(self.org.members.get(user=self.outsider).role, "editor")
        self.assertFalse(self.org.invitations.exists())


class SubmissionTests(OrganizationCase):
    def setUp(self):
        super().setUp()
        self.admin = self.user("boss", role="admin")
        self.list = f"{self.base}/opportunities"

    def create(self, **extra):
        slug = self.call("post", self.list, NOTICE | extra, expect=201).json()["slug"]
        return Opportunity.objects.get(slug=slug), f"{self.list}/{slug}"

    def review(self, item, target):
        with self.captureOnCommitCallbacks(execute=True):
            return change_status(item, target, actor=self.admin)

    def test_moderation_round_trip(self):
        item, path = self.create(status="published", verification_status="verified")
        self.assertEqual((item.status, item.verification_status), ("draft", "unverified"))
        self.assertTrue(item.is_organization_submission)
        self.call("post", f"{path}/submit", expect=204)
        self.call("patch", path, {"title": "Changed"}, expect=403)

        Opportunity.objects.filter(pk=item.pk).update(review_note="Add the delivery place.")
        self.review(item, "rejected")
        self.assertEqual(self.call("get", path).json()["review_note"], "Add the delivery place.")
        self.assertEqual(
            set(Notification.objects.values_list("user__email", "title")),
            {(u.email, "Changes needed: Supply of cement") for u in (self.owner, self.editor)},
        )
        self.assertIn("Add the delivery place.", mail.outbox[-1].body)

        self.call("patch", path, {"location": "Rubavu"}, expect=200)
        self.call("post", f"{path}/submit", expect=204)
        self.review(item, "published")
        self.call("get", f"/opportunities/{item.slug}", expect=200)
        self.call("patch", path, {"title": "Swapped after approval"}, expect=403)
        self.call("delete", path, expect=403)
        self.call("post", f"{path}/take-down", expect=204)
        self.call("get", f"/opportunities/{item.slug}", expect=404)

    def test_members_cannot_publish(self):
        _, path = self.create()
        self.call("post", f"{path}/publish", expect=404)
        self.call("post", f"{path}/take-down", expect=403)

    def test_withdraw_returns_to_draft(self):
        item, path = self.create()
        self.call("post", f"{path}/submit", expect=204)
        self.call("post", f"{path}/withdraw", expect=204)
        item.refresh_from_db()
        self.assertEqual(item.status, "draft")

    def test_notices_collected_by_staff_are_not_shown(self):
        staff = make_opportunity(organization=self.org, status="draft", review_note="internal")
        self.assertEqual(self.call("get", self.list).json()["count"], 0)
        self.call("get", f"{self.list}/{staff.slug}", expect=404)
        self.call("patch", f"{self.list}/{staff.slug}", {"title": "x"}, expect=404)

    def test_invalid_values_are_field_errors(self):
        for extra, field in [
            ({"deadline_at": "2020-01-01T00:00:00Z"}, "deadline_at"),
            ({"value_min": "5", "value_max": "1", "currency": "RWF"}, "value_max"),
            ({"value_min": "5"}, "currency"),
            ({"value_min": "-5", "currency": "RWF"}, "value_min"),
            ({"currency": "R1"}, "currency"),
            ({"open_to": ["aliens"]}, "open_to"),
            ({"category": "nope"}, "category"),
        ]:
            error = self.call("post", self.list, NOTICE | extra, expect=400).json()["error"]
            self.assertIn(field, error["fields"], extra)

    def test_attachments(self):
        _, path = self.create()
        upload = SimpleUploadedFile("Terms.pdf", b"%PDF-1.7")
        data = self.call(
            "post", f"{path}/attachments", {"file": upload}, format="multipart", expect=201
        ).json()
        fake = SimpleUploadedFile("Terms.pdf", b"<html>")
        self.call("post", f"{path}/attachments", {"file": fake}, format="multipart", expect=400)

        download = f"/opportunities/{path.rsplit('/', 1)[1]}/attachments/{data['id']}"
        self.as_user(self.editor)
        response = self.call("get", download, expect=200)
        self.assertEqual(b"".join(response.streaming_content), b"%PDF-1.7")
        self.as_user(self.outsider).call("get", download, expect=404)

        folder = os.path.join(settings.MEDIA_ROOT, "attachments")
        self.assertEqual(len(os.listdir(folder)), 1)
        self.as_user(self.owner).call("delete", f"{path}/attachments/{data['id']}", expect=204)
        self.assertEqual(os.listdir(folder), [])

    def test_admin_cannot_send_an_expired_draft_to_review(self):
        item = make_opportunity(status="draft", deadline_days=-1)
        with self.assertRaises(ValidationError):
            change_status(item, "pending", actor=self.admin)
