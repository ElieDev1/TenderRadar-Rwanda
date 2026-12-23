"""Account workflows. Views validate input and shape responses; the rules live here."""

from django.contrib.auth.hashers import make_password
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.utils import timezone

from apps.audit.services import record

from . import tasks
from .models import User
from .tokens import user_from_reset_params, user_from_verification_token


def _after_commit(task, user):
    transaction.on_commit(lambda: task.delay(user.pk))


def register(*, email, password, full_name, role, request=None):
    """Create an account, or quietly handle an address that is already in use.

    The caller must answer identically in every case, so that the form does not
    reveal who has an account.
    """
    if role not in User.SELF_SERVICE_ROLES:
        raise ValueError("This role cannot be self-assigned.")
    try:
        with transaction.atomic():
            user = User.objects.create_user(email, password, full_name=full_name, role=role)
            record("user.registered", target=user, request=request, role=role)
            _after_commit(tasks.send_verification_email, user)
            return
    except IntegrityError:
        pass  # The address is taken.

    with transaction.atomic():
        user = (
            User.objects.select_for_update()
            .filter(email=User.objects.normalize_email(email))
            .first()
        )
        if user is None or not user.is_active:
            return
        if user.is_email_verified:
            _after_commit(tasks.send_account_exists_email, user)
            return
        if user.role in User.SELF_SERVICE_ROLES:
            # Nobody has proved ownership yet, so the latest registration wins. This stops
            # someone reserving another person's address with a password they know.
            user.full_name = full_name
            user.role = role
            user.password = make_password(password)
            user.save(update_fields=["full_name", "role", "password", "updated_at"])
        _after_commit(tasks.send_verification_email, user)


def resend_verification(email):
    user = User.objects.filter(email=User.objects.normalize_email(email)).first()
    if user is not None and not user.is_email_verified:
        _after_commit(tasks.send_verification_email, user)


def verify_email(token, request=None):
    user = user_from_verification_token(token)
    if user is None:
        return False
    if not user.is_email_verified:
        user.email_verified_at = timezone.now()
        user.save(update_fields=["email_verified_at", "updated_at"])
        record("user.email_verified", target=user, request=request)
    return True


def request_password_reset(email):
    user = User.objects.filter(email=User.objects.normalize_email(email), is_active=True).first()
    if user is not None:
        _after_commit(tasks.send_password_reset_email, user)


@transaction.atomic
def set_password(user, password, *, action, request=None):
    """Change a password. Django invalidates the user's existing sessions."""
    user.set_password(password)
    user.save(update_fields=["password", "updated_at"])
    record(action, target=user, request=request)
    _after_commit(tasks.send_password_changed_email, user)


@transaction.atomic
def reset_password(uid, token, password, request=None):
    user = user_from_reset_params(uid, token)
    if user is None:
        return False
    if not user.is_email_verified:
        # The link was delivered to this mailbox, which proves ownership.
        user.email_verified_at = timezone.now()
        user.save(update_fields=["email_verified_at", "updated_at"])
    set_password(user, password, action="user.password_reset", request=request)
    return True


@transaction.atomic
def delete_account(user, request=None):
    """Erase the account and everything personal attached to it.

    Opportunities of an organization stay, because they belong to the organization. Audit entries
    stay without a name.
    """
    from apps.organizations.models import OrganizationInvitation
    from apps.organizations.services import owned_alone_with_colleagues

    if user.role == User.Role.ADMIN:
        raise ValidationError("Another administrator must remove an administrator account.")
    blocked = owned_alone_with_colleagues(user)
    if blocked:
        names = ", ".join(organization.name for organization in blocked)
        raise ValidationError(f"First make another person an owner of {names}.")
    record("user.deleted", target=user, request=request)
    OrganizationInvitation.objects.filter(email=user.email).delete()
    user.delete()
