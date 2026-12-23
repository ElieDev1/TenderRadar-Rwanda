from django.urls import path

from . import views

urlpatterns = [
    path("opportunities", views.OpportunityListView.as_view(), name="opportunity-list"),
    path("opportunity-filters", views.FilterOptionsView.as_view(), name="opportunity-filters"),
    path(
        "opportunities/<slug:slug>",
        views.OpportunityDetailView.as_view(),
        name="opportunity-detail",
    ),
    path(
        "opportunities/<slug:slug>/attachments/<int:pk>",
        views.AttachmentDownloadView.as_view(),
        name="opportunity-attachment",
    ),
]
