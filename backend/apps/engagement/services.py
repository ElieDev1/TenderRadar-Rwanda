from django.core import signing
from django.db import transaction
from django.db.models import Case, IntegerField, Q, Value, When
from django.utils import timezone

from apps.opportunities.models import Opportunity

from .models import Delivery, Notification, Preferences

_UNSUBSCRIBE_SALT = "engagement.unsubscribe"

# Notification kind -> the preference that controls it.
PREFERENCE_FIELD = {
    Notification.Kind.DEADLINE: "notify_deadlines",
    Notification.Kind.MATCH: "notify_matches",
    Notification.Kind.SUBMISSION: "notify_submissions",
}


def preferences_for(user):
    return Preferences.objects.get_or_create(user=user)[0]


def notify(user, kind, *, title, path, dedupe_key, body=""):
    """Create a notification once, and email it if the person wants that."""
    from .tasks import send_notification_email

    delivery = getattr(preferences_for(user), PREFERENCE_FIELD[kind])
    if delivery == Delivery.NONE or not user.is_active:
        return None
    notification, created = Notification.objects.get_or_create(
        user=user,
        dedupe_key=dedupe_key,
        defaults={"kind": kind, "title": title, "path": path, "body": body},
    )
    if created and delivery == Delivery.EMAIL:
        transaction.on_commit(lambda: send_notification_email.delay(notification.pk))
    return notification if created else None


def unsubscribe_token(user_id, kind):
    return signing.dumps([user_id, kind], salt=_UNSUBSCRIBE_SALT)


def unsubscribe(token):
    """Stop emails of one kind, without logging in. In-app notifications continue."""
    try:
        user_id, kind = signing.loads(token, salt=_UNSUBSCRIBE_SALT)
    except signing.BadSignature:
        return False
    field = PREFERENCE_FIELD[kind]
    Preferences.objects.filter(user_id=user_id, **{field: Delivery.EMAIL}).update(
        **{field: Delivery.IN_APP}
    )
    return True


def recommend(user, limit=6):
    """Open opportunities that fit the person's interests. Returns none if they set none."""
    preferences = preferences_for(user)
    categories = list(preferences.categories.values_list("pk", flat=True))
    if not preferences.kinds and not categories:
        return Opportunity.objects.none()

    def points(condition, value):
        return Case(
            When(condition, then=Value(value)), default=Value(0), output_field=IntegerField()
        )

    queryset = (
        Opportunity.objects.open()
        .filter(Q(kind__in=preferences.kinds) | Q(category__in=categories))
        .exclude(saved_by__user=user)
        .select_related("organization", "category")
    )
    if preferences.applicant_type:
        queryset = queryset.filter(
            Q(open_to=[]) | Q(open_to__contains=[preferences.applicant_type])
        )
    return queryset.annotate(
        score=points(Q(kind__in=preferences.kinds), 2)
        + points(Q(category__in=categories), 2)
        + points(Q(country=preferences.country) if preferences.country else Q(pk__in=[]), 1)
    ).order_by("-score", "-published_at", "-id")[:limit]


def mark_read(user, ids=None):
    queryset = user.notifications.filter(read_at__isnull=True)
    if ids is not None:
        queryset = queryset.filter(pk__in=ids)
    queryset.update(read_at=timezone.now())
