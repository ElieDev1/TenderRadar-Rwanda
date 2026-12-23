import hashlib

from rest_framework.throttling import AnonRateThrottle, SimpleRateThrottle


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
