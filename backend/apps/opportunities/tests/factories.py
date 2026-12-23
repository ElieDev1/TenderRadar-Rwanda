from datetime import timedelta
from itertools import count

from django.utils import timezone

from apps.opportunities.models import Category, Opportunity
from apps.organizations.models import Organization

_n = count(1)


def make_organization(**extra):
    data = {"name": f"Organization {next(_n)}", "organization_type": "government", "country": "RW"}
    return Organization.objects.create(**data | extra)


def make_opportunity(category=None, deadline_days=30, **extra):
    now = timezone.now()
    data = {
        "title": f"Notice {next(_n)}",
        "kind": "tender",
        "country": "RW",
        "description": "Details of the notice.",
        "source_url": "https://example.com/notice",
        "status": "published",
        "published_at": now,
        "deadline_at": None if deadline_days is None else now + timedelta(days=deadline_days),
    } | extra
    if "organization" not in data:
        data["organization"] = make_organization()
    if category:
        data["category"] = Category.objects.get(slug=category)
    return Opportunity.objects.create(**data)
