"""Read queries for the public API."""

from datetime import timedelta

from django.contrib.postgres.search import SearchQuery, SearchRank
from django.db.models import Count, F, Q
from django.utils import timezone

from apps.organizations.models import Organization, VerificationStatus

from .models import Category, Opportunity

# Query parameter -> field lookup, for filters that are a plain comparison.
_EXACT = {
    "category": "category__slug",
    "organization": "organization__slug",
    "organization_type": "organization__organization_type",
    "country": "country",
    "scope": "scope",
}


def search_opportunities(params):
    queryset = Opportunity.objects.select_related("organization", "category").defer(
        "search_vector", "description", "eligibility", "requirements", "application_instructions"
    )
    queryset = queryset.public() if params["include_closed"] else queryset.open()
    queryset = queryset.filter(
        **{lookup: params[name] for name, lookup in _EXACT.items() if params.get(name)}
    )
    now = timezone.now()
    if params.get("kind"):
        queryset = queryset.filter(kind__in=params["kind"])
    if params.get("open_to"):
        queryset = queryset.filter(open_to__contains=[params["open_to"]])
    if params["verified"]:
        queryset = queryset.filter(verification_status=VerificationStatus.VERIFIED)
    if params.get("closing_within"):
        queryset = queryset.filter(
            deadline_at__gt=now, deadline_at__lte=now + timedelta(days=params["closing_within"])
        )
    if params.get("published_within"):
        queryset = queryset.filter(
            published_at__gte=now - timedelta(days=params["published_within"])
        )

    text = params.get("q", "").strip()
    if text:
        query = SearchQuery(text, search_type="websearch", config="english")
        queryset = queryset.filter(
            Q(search_vector=query) | Q(organization__name__icontains=text)
        ).annotate(rank=SearchRank(F("search_vector"), query))

    ordering = params.get("ordering") or ("relevance" if text else "newest")
    if ordering == "relevance" and text:
        return queryset.order_by("-rank", "-published_at", "-id")
    if ordering == "deadline":
        return queryset.order_by(F("deadline_at").asc(nulls_last=True), "id")
    return queryset.order_by("-published_at", "-id")


def filter_options():
    """Choices for the search form, with live counts of open opportunities per kind."""
    is_open = Opportunity.objects.open()
    counts = dict(is_open.order_by().values_list("kind").annotate(total=Count("id")))
    return {
        "kinds": [
            {"value": value, "label": label, "count": counts.get(value, 0)}
            for value, label in Opportunity.Kind.choices
        ],
        "categories": [
            {"value": slug, "label": name}
            for slug, name in Category.objects.values_list("slug", "name")
        ],
        "organization_types": _choices(Organization.Type),
        "applicants": _choices(Opportunity.Applicant),
        "scopes": _choices(Opportunity.Scope),
        "countries": list(
            Opportunity.objects.public()
            .order_by("country")
            .values_list("country", flat=True)
            .distinct()
        ),
    }


def _choices(enum):
    return [{"value": value, "label": label} for value, label in enum.choices]
