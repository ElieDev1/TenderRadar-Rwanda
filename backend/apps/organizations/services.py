from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction

from apps.accounts.models import User
from apps.audit.services import record

from .models import MemberRole, Organization, OrganizationInvitation, OrganizationMember
from .tasks import send_invitation_email


def _join(user, organization, role):
    member, _ = OrganizationMember.objects.get_or_create(
        organization=organization, user=user, defaults={"role": role}
    )
    if user.role == User.Role.USER:
        user.role = User.Role.ORGANIZATION
        user.save(update_fields=["role", "updated_at"])
    return member


def create_organization(user, *, request=None, **data):
    try:
        with transaction.atomic():
            organization = Organization.objects.create(**data)
            _join(user, organization, MemberRole.OWNER)
            record("organization.created", target=organization, actor=user, request=request)
            return organization
    except IntegrityError as exc:
        raise ValidationError(
            {
                "name": "An organization with this name already exists. If you work there, ask a "
                "colleague to invite you, or contact us."
            }
        ) from exc


@transaction.atomic
def invite(organization, *, email, role, actor, request=None):
    email = User.objects.normalize_email(email)
    if organization.members.filter(user__email=email).exists():
        raise ValidationError({"email": "This person is already a member."})
    invitation, _ = OrganizationInvitation.objects.update_or_create(
        organization=organization, email=email, defaults={"role": role, "invited_by": actor}
    )
    record("organization.member_invited", target=organization, actor=actor, request=request)
    transaction.on_commit(lambda: send_invitation_email.delay(invitation.pk))
    return invitation


@transaction.atomic
def accept_invitation(invitation, user, request=None):
    member = _join(user, invitation.organization, invitation.role)
    invitation.delete()
    record("organization.member_joined", target=member.organization, actor=user, request=request)
    return member


def _require_other_owner(member):
    # Lock the organization, so two owners cannot remove each other at the same moment.
    Organization.objects.select_for_update().get(pk=member.organization_id)
    others = OrganizationMember.objects.filter(
        organization=member.organization_id, role=MemberRole.OWNER
    ).exclude(pk=member.pk)
    if member.is_owner and not others.exists():
        raise ValidationError("An organization needs at least one owner. Choose another first.")


@transaction.atomic
def change_member_role(member, role, *, actor, request=None):
    if role != MemberRole.OWNER:
        _require_other_owner(member)
    member.role = role
    member.save(update_fields=["role"])
    record(
        "organization.member_role_changed",
        target=member.organization, actor=actor, request=request, user=member.user_id, role=role,
    )  # fmt: skip


@transaction.atomic
def remove_member(member, *, actor, request=None):
    _require_other_owner(member)
    record(
        "organization.member_removed",
        target=member.organization, actor=actor, request=request, user=member.user_id,
    )  # fmt: skip
    member.delete()


def owned_alone_with_colleagues(user):
    """Organizations that would be left without an owner while other people still use them."""
    return [
        m.organization
        for m in user.memberships.filter(role=MemberRole.OWNER).select_related("organization")
        if not m.organization.members.filter(role=MemberRole.OWNER).exclude(user=user).exists()
        and m.organization.members.exclude(user=user).exists()
    ]
