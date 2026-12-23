from django.conf import settings
from django.contrib.postgres.fields import ArrayField
from django.db import models

from apps.common.fields import CountryField
from apps.opportunities.models import Category, Opportunity


class SavedOpportunity(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="saved"
    )
    opportunity = models.ForeignKey(Opportunity, on_delete=models.CASCADE, related_name="saved_by")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [models.UniqueConstraint(fields=["user", "opportunity"], name="saved_unique")]

    def __str__(self):
        return f"{self.user_id} saved {self.opportunity_id}"


class OpportunityView(models.Model):
    """The last time a logged-in person opened an opportunity. Visitors are not tracked."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="views"
    )
    opportunity = models.ForeignKey(Opportunity, on_delete=models.CASCADE, related_name="+")
    viewed_at = models.DateTimeField()

    class Meta:
        ordering = ["-viewed_at"]
        constraints = [models.UniqueConstraint(fields=["user", "opportunity"], name="view_unique")]
        indexes = [models.Index(fields=["user", "-viewed_at"], name="view_recent_idx")]

    def __str__(self):
        return f"{self.user_id} viewed {self.opportunity_id}"


class Delivery(models.TextChoices):
    NONE = "none", "Off"
    IN_APP = "in_app", "On TenderRadar"
    EMAIL = "email", "On TenderRadar and by email"


class Preferences(models.Model):
    """Interests used for recommendations, and how the person wants to be notified."""

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="preferences"
    )
    kinds = ArrayField(
        models.CharField(max_length=30, choices=Opportunity.Kind.choices), default=list, blank=True
    )
    categories = models.ManyToManyField(Category, blank=True, related_name="+")
    applicant_type = models.CharField(
        max_length=20, choices=Opportunity.Applicant.choices, blank=True
    )
    country = CountryField(blank=True)

    notify_deadlines = models.CharField(
        max_length=10, choices=Delivery.choices, default=Delivery.EMAIL
    )
    notify_matches = models.CharField(
        max_length=10, choices=Delivery.choices, default=Delivery.EMAIL
    )
    notify_submissions = models.CharField(
        max_length=10, choices=Delivery.choices, default=Delivery.EMAIL
    )
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Preferences of {self.user_id}"


class OpportunityAlert(models.Model):
    """A saved search that is checked for newly published opportunities."""

    class Frequency(models.TextChoices):
        DAILY = "daily", "Every day"
        WEEKLY = "weekly", "Every Monday"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="alerts"
    )
    name = models.CharField(max_length=100)
    filters = models.JSONField(default=dict)
    frequency = models.CharField(max_length=10, choices=Frequency.choices, default=Frequency.DAILY)
    is_active = models.BooleanField(default=True)
    last_checked_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["is_active", "frequency"], name="alert_due_idx")]

    def __str__(self):
        return self.name


class Notification(models.Model):
    class Kind(models.TextChoices):
        DEADLINE = "deadline", "Deadline reminder"
        MATCH = "match", "New match"
        SUBMISSION = "submission", "Submission update"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="notifications"
    )
    kind = models.CharField(max_length=20, choices=Kind.choices)
    title = models.CharField(max_length=400)
    body = models.TextField(blank=True)
    path = models.CharField(max_length=1000, help_text="Page on the site, starting with /.")
    # Makes repeated or retried tasks harmless.
    dedupe_key = models.CharField(max_length=120)
    read_at = models.DateTimeField(null=True, blank=True)
    emailed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]
        constraints = [
            models.UniqueConstraint(fields=["user", "dedupe_key"], name="notification_once")
        ]
        indexes = [
            models.Index(fields=["user", "-created_at"], name="notification_recent_idx"),
            models.Index(
                fields=["user"],
                name="notification_unread_idx",
                condition=models.Q(read_at__isnull=True),
            ),
        ]

    def __str__(self):
        return self.title
