import ipaddress

from rest_framework.throttling import BaseThrottle

from .models import AuditLog


def client_ip(request):
    """Client address, honouring only the configured number of trusted proxies."""
    ident = (BaseThrottle().get_ident(request) or "").strip()
    try:
        return str(ipaddress.ip_address(ident))
    except ValueError:
        return None


def record(action, *, target=None, actor=None, request=None, **metadata):
    """Write an audit entry. Never pass passwords, tokens or document contents."""
    if actor is None and request is not None and request.user.is_authenticated:
        actor = request.user
    return AuditLog.objects.create(
        actor=actor,
        action=action,
        target_type=target._meta.label_lower if target is not None else "",
        target_id=str(target.pk) if target is not None else "",
        metadata=metadata,
        ip_address=client_ip(request) if request is not None else None,
    )
