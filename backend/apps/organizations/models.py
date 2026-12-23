from django.db import models

from apps.common.fields import CountryField, unique_slug


class VerificationStatus(models.TextChoices):
    UNVERIFIED = "unverified", "Unverified"
    UNDER_REVIEW = "under_review", "Under review"
    VERIFIED = "verified", "Verified"
    REJECTED = "rejected", "Rejected"


class Organization(models.Model):
    # Adding a type needs one line here and no change to stored data.
    class Type(models.TextChoices):
        GOVERNMENT = "government", "Government"
        PRIVATE_COMPANY = "private_company", "Private company"
        NGO = "ngo", "NGO"
        INTERNATIONAL = "international", "International organization"
        UNIVERSITY = "university", "University or school"
        FOUNDATION = "foundation", "Foundation"
        OTHER = "other", "Other"

    name = models.CharField(max_length=200)
    slug = models.SlugField(max_length=100, unique=True, editable=False)
    organization_type = models.CharField(max_length=30, choices=Type.choices, db_index=True)
    description = models.TextField(blank=True)
    country = CountryField()
    website = models.URLField(blank=True)
    contact_email = models.EmailField(blank=True)
    contact_phone = models.CharField(max_length=40, blank=True)
    verification_status = models.CharField(
        max_length=20, choices=VerificationStatus.choices, default=VerificationStatus.UNVERIFIED
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(fields=["name", "country"], name="organization_name_country")
        ]

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = unique_slug(self.name)
        super().save(*args, **kwargs)
