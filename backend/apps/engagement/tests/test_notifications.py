from datetime import timedelta
from unittest import mock

from django.core import mail
from django.utils import timezone

from apps.common.testing import ApiCase
from apps.engagement import tasks
from apps.engagement.models import Notification, OpportunityAlert, Preferences, SavedOpportunity
from apps.engagement.services import unsubscribe_token
from apps.opportunities.models import Opportunity
from apps.opportunities.tests.factories import make_opportunity


class NotificationCase(ApiCase):
    def setUp(self):
        super().setUp()
        self.aline = self.user("aline")

    def run_task(self, task, at=None):
        with (
            self.captureOnCommitCallbacks(execute=True),
            mock.patch("django.utils.timezone.now", return_value=at or timezone.now()),
        ):
            task()

    def prefer(self, **values):
        Preferences.objects.update_or_create(user=self.aline, defaults=values)


class DeadlineReminderTests(NotificationCase):
    def save(self, opportunity, days_ago=40):
        saved = SavedOpportunity.objects.create(user=self.aline, opportunity=opportunity)
        SavedOpportunity.objects.filter(pk=saved.pk).update(
            created_at=timezone.now() - timedelta(days=days_ago)
        )

    def test_reminds_at_seven_days_and_one_day_once_each(self):
        item = make_opportunity(title="Road works", deadline_days=10)
        self.save(item)
        start = timezone.now()
        for day, total in ((0, 0), (3.1, 1), (3.2, 1), (8, 1), (9.1, 2), (9.5, 2), (11, 2)):
            self.run_task(tasks.send_deadline_reminders, start + timedelta(days=day))
            self.assertEqual(Notification.objects.count(), total, day)
        self.assertEqual(len(mail.outbox), 2)
        self.assertEqual(mail.outbox[0].subject, "Closing soon: Road works")
        self.assertIn("Kigali time", mail.outbox[0].body)
        self.assertIn(f"/opportunities/{item.slug}", mail.outbox[0].body)

    def test_no_reminder_when_saved_late_or_hidden(self):
        self.save(make_opportunity(deadline_days=5), days_ago=0)
        self.save(make_opportunity(deadline_days=5, status="archived"))
        self.save(make_opportunity(deadline_days=None))
        self.run_task(tasks.send_deadline_reminders)
        self.assertFalse(Notification.objects.exists())

    def test_extended_deadline_reminds_again(self):
        item = make_opportunity(deadline_days=5)
        self.save(item)
        self.run_task(tasks.send_deadline_reminders)
        Opportunity.objects.filter(pk=item.pk).update(
            deadline_at=timezone.now() + timedelta(days=6)
        )
        self.run_task(tasks.send_deadline_reminders)
        self.assertEqual(Notification.objects.count(), 2)

    def test_delivery_preferences(self):
        self.save(make_opportunity(deadline_days=5))
        self.prefer(notify_deadlines="none")
        self.run_task(tasks.send_deadline_reminders)
        self.assertEqual((Notification.objects.count(), len(mail.outbox)), (0, 0))
        self.prefer(notify_deadlines="in_app")
        self.run_task(tasks.send_deadline_reminders)
        self.assertEqual((Notification.objects.count(), len(mail.outbox)), (1, 0))


class AlertTests(NotificationCase):
    MONDAY = 0

    def setUp(self):
        super().setUp()
        now = timezone.now().replace(hour=6)
        self.monday = now + timedelta(days=(7 - timezone.localtime(now).weekday()) % 7 or 7)

    def alert(self, **extra):
        data = {"name": "IT work", "filters": {"category": "it"}, "user": self.aline,
                "last_checked_at": timezone.now() - timedelta(hours=1)}  # fmt: skip
        return OpportunityAlert.objects.create(**data | extra)

    def test_match_is_sent_once_and_links_to_the_search(self):
        self.alert()
        make_opportunity(title="Fix servers", category="it")
        make_opportunity(title="Build a road", category="construction")
        tuesday = self.monday + timedelta(days=1)
        self.run_task(tasks.send_alerts, tuesday)
        self.run_task(tasks.send_alerts, tuesday + timedelta(days=1))
        note = Notification.objects.get()
        self.assertEqual(note.title, "1 new opportunity for “IT work”")
        self.assertEqual(note.body, "Fix servers")
        self.assertEqual(note.path, "/opportunities?category=it&ordering=newest")
        self.assertEqual(len(mail.outbox), 1)

    def test_weekly_waits_for_monday_and_paused_never_runs(self):
        self.alert(frequency="weekly")
        self.alert(is_active=False)
        make_opportunity(category="it")
        self.run_task(tasks.send_alerts, self.monday + timedelta(days=2))
        self.assertEqual(Notification.objects.count(), 0)
        self.run_task(tasks.send_alerts, self.monday + timedelta(days=7))
        self.assertEqual(Notification.objects.count(), 1)

    def test_broken_alert_does_not_stop_others(self):
        self.alert(filters={"kind": ["gone"]})
        self.alert()
        make_opportunity(category="it")
        with self.assertLogs("apps.engagement.tasks", "ERROR"):
            self.run_task(tasks.send_alerts, self.monday)
        self.assertEqual(Notification.objects.count(), 1)


class InboxTests(NotificationCase):
    def note(self, user, key):
        return Notification.objects.create(
            user=user, kind="match", title="T", path="/", dedupe_key=key
        )

    def test_mark_read_affects_own_notifications_only(self):
        mine = [self.note(self.aline, str(n)) for n in range(3)]
        other = self.note(self.user("eric"), "x")
        self.as_user(self.aline)
        self.call("post", "/me/notifications/read", {"ids": [mine[0].pk, other.pk]}, expect=204)
        self.assertEqual(self.call("get", "/me/notifications/read").json(), {"unread": 2})
        self.call("post", "/me/notifications/read", expect=204)
        self.assertEqual(self.call("get", "/me/notifications/read").json(), {"unread": 0})
        other.refresh_from_db()
        self.assertIsNone(other.read_at)

    def test_email_task_sends_once(self):
        note = self.note(self.aline, "x")
        tasks.send_notification_email(note.pk)
        tasks.send_notification_email(note.pk)
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn("/unsubscribe?token=", mail.outbox[0].extra_headers["List-Unsubscribe"])

    def test_unsubscribe_without_login(self):
        self.prefer()
        token = unsubscribe_token(self.aline.pk, "match")
        self.call("post", "/unsubscribe", {"token": token + "x"}, expect=400)
        self.call("post", "/unsubscribe", {"token": token}, expect=204)
        preferences = Preferences.objects.get(user=self.aline)
        self.assertEqual(
            (preferences.notify_matches, preferences.notify_deadlines), ("in_app", "email")
        )
