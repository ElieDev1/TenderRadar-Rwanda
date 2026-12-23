from datetime import timedelta
from urllib.parse import urlencode

from celery import shared_task
from celery.utils.log import get_task_logger
from django.conf import settings
from django.db import transaction
from django.utils import timezone

from apps.common.mail import RETRY, send_text_email
from apps.opportunities.models import Opportunity
from apps.opportunities.selectors import search_opportunities
from apps.opportunities.serializers import OpportunityQuerySerializer

from .models import Notification, OpportunityAlert, SavedOpportunity
from .services import notify, unsubscribe_token

logger = get_task_logger(__name__)

REMINDER_DAYS = (1, 7)  # Shortest first.


@shared_task(**RETRY)
@transaction.atomic
def send_notification_email(notification_id):
    # The lock and `emailed_at` stop a repeated task from sending twice.
    notification = (
        Notification.objects.select_for_update(of=("self",))
        .select_related("user")
        .filter(pk=notification_id, emailed_at__isnull=True)
        .first()
    )
    if notification is None:
        return
    user, kind = notification.user, notification.kind
    stop = f"{settings.FRONTEND_URL}/unsubscribe?" + urlencode(
        {"token": unsubscribe_token(user.pk, kind)}
    )
    paragraphs = [notification.title, notification.body, settings.FRONTEND_URL + notification.path]
    label = Notification.Kind(kind).label.lower()
    send_text_email(
        user.email,
        notification.title,
        [*filter(None, paragraphs), f"Stop emails of this kind ({label}): {stop}"],
        name=user.full_name,
        headers={"List-Unsubscribe": f"<{stop}>"},
    )
    notification.emailed_at = timezone.now()
    notification.save(update_fields=["emailed_at"])


@shared_task
def send_deadline_reminders():
    """Remind people 7 days and 1 day before the deadline of something they saved."""
    now = timezone.now()
    saved = (
        SavedOpportunity.objects.filter(
            opportunity__status=Opportunity.Status.PUBLISHED,
            opportunity__deadline_at__gt=now,
            opportunity__deadline_at__lte=now + timedelta(days=max(REMINDER_DAYS)),
        )
        .select_related("user", "opportunity")
        .iterator(chunk_size=500)
    )
    for item in saved:
        opportunity = item.opportunity
        left = opportunity.deadline_at - now
        days = next(d for d in REMINDER_DAYS if left <= timedelta(days=d))
        if item.created_at > opportunity.deadline_at - timedelta(days=days):
            continue  # Saved after this reminder was due: they have just seen the deadline.
        local = timezone.localtime(opportunity.deadline_at)
        when = f"{local.day} {local:%B %Y}"
        if opportunity.deadline_has_time:
            when += f" at {local:%H:%M} Kigali time"
        notify(
            item.user,
            Notification.Kind.DEADLINE,
            title=f"Closing soon: {opportunity.title}",
            body=f"The deadline is {when}.",
            path=f"/opportunities/{opportunity.slug}",
            # Includes the deadline, so an extended deadline triggers new reminders.
            dedupe_key=f"deadline:{opportunity.pk}:{opportunity.deadline_at:%Y%m%d%H%M}:{days}",
        )


@shared_task
def send_alerts():
    """Runs daily. Weekly alerts are checked on Mondays."""
    due = OpportunityAlert.objects.filter(is_active=True).select_related("user")
    if timezone.localtime().weekday() != 0:
        due = due.filter(frequency=OpportunityAlert.Frequency.DAILY)
    for alert in due.iterator(chunk_size=500):
        try:
            check_alert(alert)
        except Exception:  # One broken alert must not stop the others.
            logger.exception("Alert %s failed", alert.pk)


@transaction.atomic
def check_alert(alert):
    # A short delay lets publications that are still being committed settle.
    until = timezone.now() - timedelta(minutes=1)
    query = OpportunityQuerySerializer(data=alert.filters)
    query.is_valid(raise_exception=True)
    found = search_opportunities(query.validated_data).filter(
        published_at__gt=alert.last_checked_at, published_at__lte=until
    )
    count = found.count()
    if count:
        titles = list(found.values_list("title", flat=True)[:5])
        more = [f"and {count - len(titles)} more"] if count > len(titles) else []
        noun = "opportunity" if count == 1 else "opportunities"
        notify(
            alert.user,
            Notification.Kind.MATCH,
            title=f"{count} new {noun} for “{alert.name}”",
            body="\n".join([*titles, *more]),
            path=f"/opportunities?{urlencode({**alert.filters, 'ordering': 'newest'}, doseq=True)}",
            dedupe_key=f"alert:{alert.pk}:{until:%Y%m%d%H%M%S}",
        )
    alert.last_checked_at = until
    alert.save(update_fields=["last_checked_at"])
