from django.contrib import admin
from django.urls import include, path

from apps.common.views import HealthView
from apps.contact.views import ContactView

# API paths have no trailing slash: Next.js strips them before proxying.
api_v1 = [
    path("health", HealthView.as_view(), name="health"),
    path("auth/", include("apps.accounts.urls")),
    path("", include("apps.opportunities.urls")),
    path("", include("apps.organizations.urls")),
    path("", include("apps.engagement.urls")),
    path("contact", ContactView.as_view(), name="contact"),
]

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/", include(api_v1)),
]
