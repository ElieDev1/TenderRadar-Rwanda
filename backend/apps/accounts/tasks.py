"""Account emails. Tasks take a user id; tokens are created here, never queued."""

from urllib.parse import urlencode

from celery import shared_task
from django.conf import settings
from django.core.mail import send_mail

from .models import User
from .tokens import make_reset_params, make_verification_token

_RETRY = {"autoretry_for": (OSError,), "retry_backoff": True, "max_retries": 5}


def _link(path, **params):
    return f"{settings.FRONTEND_URL}{path}?{urlencode(params)}"


def _send(user, subject, paragraphs):
    body = "\n\n".join([f"Hello {user.full_name},", *paragraphs, "TenderRadar Rwanda"])
    send_mail(subject, body, settings.DEFAULT_FROM_EMAIL, [user.email])


@shared_task(**_RETRY)
def send_verification_email(user_id):
    user = User.objects.filter(pk=user_id, is_active=True, email_verified_at=None).first()
    if user is None:
        return
    _send(
        user,
        "Confirm your email address",
        [
            "Open this link to confirm your email address and activate your account:",
            _link("/verify-email", token=make_verification_token(user)),
            "The link works for 3 days.",
            "If you did not create a TenderRadar account, ignore this email and do not open "
            "the link.",
        ],
    )


@shared_task(**_RETRY)
def send_account_exists_email(user_id):
    user = User.objects.filter(pk=user_id, is_active=True).first()
    if user is None:
        return
    _send(
        user,
        "You already have an account",
        [
            "Someone tried to create a TenderRadar account with this email address, but you "
            "already have one. Nothing has changed.",
            f"Log in: {settings.FRONTEND_URL}/login",
            f"Forgotten your password? {settings.FRONTEND_URL}/forgot-password",
        ],
    )


@shared_task(**_RETRY)
def send_password_reset_email(user_id):
    user = User.objects.filter(pk=user_id, is_active=True).first()
    if user is None:
        return
    uid, token = make_reset_params(user)
    _send(
        user,
        "Reset your password",
        [
            "Open this link to choose a new password:",
            _link("/reset-password", uid=uid, token=token),
            "The link works once, for 1 hour. If you did not ask for it, ignore this email.",
        ],
    )


@shared_task(**_RETRY)
def send_password_changed_email(user_id):
    user = User.objects.filter(pk=user_id, is_active=True).first()
    if user is None:
        return
    _send(
        user,
        "Your password was changed",
        [
            "The password for your TenderRadar account was just changed, and other devices "
            "were logged out.",
            "If this was not you, reset your password now: "
            f"{settings.FRONTEND_URL}/forgot-password",
        ],
    )
