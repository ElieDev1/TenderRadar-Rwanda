from django.dispatch import receiver

from apps.opportunities.models import Opportunity
from apps.opportunities.signals import status_changed

from .models import Notification
from .services import notify

_TITLES = {
    Opportunity.Status.PUBLISHED: "Published: {}",
    Opportunity.Status.REJECTED: "Changes needed: {}",
}


@receiver(status_changed)
def tell_organization(sender, opportunity, previous, actor, **kwargs):
    title = _TITLES.get(opportunity.status)
    if title is None or not opportunity.is_organization_submission:
        return
    rejected = opportunity.status == Opportunity.Status.REJECTED
    organization = opportunity.organization
    for member in organization.members.select_related("user"):
        notify(
            member.user,
            Notification.Kind.SUBMISSION,
            title=title.format(opportunity.title),
            body=opportunity.review_note if rejected else "",
            path=f"/organization/{organization.slug}/opportunities/{opportunity.slug}",
            # `updated_at` separates a second rejection from the first.
            dedupe_key=f"status:{opportunity.pk}:{opportunity.updated_at:%Y%m%d%H%M%S%f}",
        )
