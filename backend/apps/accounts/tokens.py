"""Signed tokens for links sent by email."""

from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.core import signing
from django.utils.crypto import constant_time_compare, salted_hmac
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode

from .models import User

_VERIFY_SALT = "accounts.verify-email"


def _fingerprint(user):
    # Tied to the password, so re-registering an unverified address kills older links.
    return salted_hmac(_VERIFY_SALT, f"{user.email}:{user.password}").hexdigest()[:32]


def make_verification_token(user):
    return signing.dumps({"uid": user.pk, "fp": _fingerprint(user)}, salt=_VERIFY_SALT)


def user_from_verification_token(token):
    try:
        data = signing.loads(token, salt=_VERIFY_SALT, max_age=settings.EMAIL_VERIFICATION_TIMEOUT)
    except signing.BadSignature:  # Also covers SignatureExpired.
        return None
    user = User.objects.filter(pk=data["uid"], is_active=True).first()
    if user is None or not constant_time_compare(data["fp"], _fingerprint(user)):
        return None
    return user


def make_reset_params(user):
    return urlsafe_base64_encode(force_bytes(user.pk)), default_token_generator.make_token(user)


def user_from_reset_params(uid, token):
    try:
        pk = int(force_str(urlsafe_base64_decode(uid)))
        user = User.objects.filter(pk=pk, is_active=True).first()
    except (ValueError, OverflowError):
        return None
    if user is None or not default_token_generator.check_token(user, token):
        return None
    return user
