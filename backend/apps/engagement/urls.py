from django.urls import path

from . import views

urlpatterns = [
    path("me/dashboard", views.DashboardView.as_view()),
    path("me/saved", views.SavedListView.as_view()),
    path("me/saved/<slug:slug>", views.SavedDetailView.as_view()),
    path("me/viewed/<slug:slug>", views.RecordViewView.as_view()),
    path("me/alerts", views.AlertListView.as_view()),
    path("me/alerts/<int:pk>", views.AlertDetailView.as_view()),
    path("me/notifications", views.NotificationListView.as_view()),
    path("me/notifications/read", views.NotificationReadView.as_view()),
    path("me/preferences", views.PreferencesView.as_view()),
    path("me/export", views.ExportView.as_view()),
    path("unsubscribe", views.UnsubscribeView.as_view()),
]
