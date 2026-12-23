from django.urls import path, re_path

from . import views

mine = "me/organizations/<slug:slug>"
submission = f"{mine}/opportunities/<slug:opportunity>"

urlpatterns = [
    path("organizations", views.PublicOrganizationListView.as_view()),
    path("organizations/<slug:slug>", views.PublicOrganizationDetailView.as_view()),
    path("me/organizations", views.MyOrganizationsView.as_view()),
    path("me/invitations/<int:pk>", views.MyInvitationView.as_view()),
    path(mine, views.MyOrganizationView.as_view()),
    path(f"{mine}/people", views.PeopleView.as_view()),
    path(f"{mine}/people/<int:pk>", views.MemberDetailView.as_view()),
    path(f"{mine}/invitations", views.InvitationListView.as_view()),
    path(f"{mine}/invitations/<int:pk>", views.InvitationDetailView.as_view()),
    path(f"{mine}/opportunities", views.SubmissionListView.as_view()),
    path(submission, views.SubmissionDetailView.as_view()),
    path(f"{submission}/attachments", views.SubmissionAttachmentsView.as_view()),
    path(f"{submission}/attachments/<int:pk>", views.SubmissionAttachmentView.as_view()),
    re_path(
        r"^me/organizations/(?P<slug>[-\w]+)/opportunities/(?P<opportunity>[-\w]+)/"
        r"(?P<action>submit|withdraw|take-down)$",
        views.SubmissionStatusView.as_view(),
    ),
]
