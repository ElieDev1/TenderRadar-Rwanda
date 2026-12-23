"""Moderation workflow. Status changes happen only here, and each one is audited."""

from django.core.exceptions import ValidationError
from django.db import transaction
from django.utils import timezone

from apps.audit.services import record

from .models import Opportunity
from .signals import status_changed

S = Opportunity.Status

_ALLOWED_FROM = {
    S.DRAFT: {S.PENDING},
    S.PENDING: {S.DRAFT, S.REJECTED},
    S.PUBLISHED: {S.DRAFT, S.PENDING, S.REJECTED, S.ARCHIVED},
    S.REJECTED: {S.DRAFT, S.PENDING, S.PUBLISHED},
    S.ARCHIVED: {S.DRAFT, S.PENDING, S.PUBLISHED, S.REJECTED, S.EXPIRED},
}


def allowed_transitions(opportunity):
    return [target for target, sources in _ALLOWED_FROM.items() if opportunity.status in sources]


@transaction.atomic
def change_status(opportunity, target, *, actor, request=None):
    current = Opportunity.objects.select_for_update().get(pk=opportunity.pk)
    if current.status not in _ALLOWED_FROM[target]:
        raise ValidationError(
            f"An opportunity that is {current.get_status_display().lower()} cannot be "
            f"changed to {S(target).label.lower()}."
        )
    if target in (S.PENDING, S.PUBLISHED):
        _check_publishable(current)
    if target == S.PUBLISHED:
        current.published_at = current.published_at or timezone.now()
    if target == S.REJECTED and not current.review_note.strip():
        raise ValidationError("Write a review note that explains the rejection.")

    previous, current.status = current.status, target
    if target in (S.PUBLISHED, S.REJECTED):
        current.reviewed_by = actor
    current.save(update_fields=["status", "published_at", "reviewed_by", "updated_at"])
    record(f"opportunity.{target}", target=current, actor=actor, request=request, previous=previous)
    status_changed.send(Opportunity, opportunity=current, previous=previous, actor=actor)
    return current


def _check_publishable(opportunity):
    if not opportunity.source_url and not opportunity.is_organization_submission:
        raise ValidationError(
            "Add the original notice URL, or mark it as an organization submission."
        )
    if opportunity.deadline_at and opportunity.deadline_at <= timezone.now():
        raise ValidationError("The deadline has already passed.")
