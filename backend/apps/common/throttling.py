import hashlib

from django.conf import settings
from django.utils.crypto import constant_time_compare
from rest_framework.throttling import AnonRateThrottle, SimpleRateThrottle, UserRateThrottle


class PublicRateThrottle(AnonRateThrottle):
    """Per-address limit that does not count pages rendered by our own frontend server.

    Without the exemption, all visitors would share the frontend server's address.
    """

    def allow_request(self, request, view):
        key = settings.FRONTEND_API_KEY
        sent = request.headers.get("X-Frontend-Key", "")
        if key and constant_time_compare(sent, key):
            return True
        return super().allow_request(request, view)


class AuthIPThrottle(AnonRateThrottle):
    """Per-address limit shared by all public authentication endpoints."""

    scope = "auth_ip"


class _AccountThrottle(SimpleRateThrottle):
    """Limit by the submitted email, so changing IP address does not reset it."""

    def get_cache_key(self, request, view):
        email = request.data.get("email") if isinstance(request.data, dict) else None
        if not isinstance(email, str) or not email.strip():
            return None
        ident = hashlib.sha256(email.strip().lower().encode()).hexdigest()
        return self.cache_format % {"scope": self.scope, "ident": ident}


class LoginAccountThrottle(_AccountThrottle):
    scope = "login_account"


class EmailAccountThrottle(_AccountThrottle):
    """Stops anyone using our forms to flood a mailbox."""

    scope = "email_account"


class OrganizationCreateThrottle(UserRateThrottle):
    scope = "organization_create"


class InvitationThrottle(UserRateThrottle):
    scope = "invitation"


class ContactThrottle(AnonRateThrottle):
    scope = "contact"

    def get_cache_key(self, request, view):
        # Unlike the parent class, count logged-in senders too.
        return self.cache_format % {"scope": self.scope, "ident": self.get_ident(request)}
