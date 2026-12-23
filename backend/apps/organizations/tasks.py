from celery import shared_task
from django.conf import settings

from apps.common.mail import RETRY, send_text_email

from .models import OrganizationInvitation


@shared_task(**RETRY)
def send_invitation_email(invitation_id):
    invitation = (
        OrganizationInvitation.objects.select_related("organization").filter(pk=invitation_id)
    ).first()
    if invitation is None:
        return
    send_text_email(
        invitation.email,
        f"Invitation to join {invitation.organization.name}",
        [
            f"You are invited to help manage {invitation.organization.name} on TenderRadar.",
            "To accept, log in or create an account with this email address, then open:",
            f"{settings.FRONTEND_URL}/organization",
            "If you do not know this organization, ignore this email.",
        ],
    )
