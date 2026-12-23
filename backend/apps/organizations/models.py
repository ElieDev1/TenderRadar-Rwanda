from django.conf import settings
from django.db import models
from django.db.models import Exists, OuterRef, Q

from apps.common.fields import CountryField, unique_slug


class VerificationStatus(models.TextChoices):
    UNVERIFIED = "unverified", "Unverified"
    UNDER_REVIEW = "under_review", "Under review"
    VERIFIED = "verified", "Verified"
    REJECTED = "rejected", "Rejected"


class OrganizationQuerySet(models.QuerySet):
    def public(self):
        """Organizations we have verified, or that have a published opportunity.

        New accounts can create organizations freely, so others stay hidden.
        """
        from apps.opportunities.models import Opportunity

        published = Opportunity.objects.public().filter(organization=OuterRef("pk"))
        return self.filter(Q(verification_status=VerificationStatus.VERIFIED) | Exists(published))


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

    objects = OrganizationQuerySet.as_manager()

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


class MemberRole(models.TextChoices):
    OWNER = "owner", "Owner"
    EDITOR = "editor", "Editor"


class OrganizationMember(models.Model):
    """Gives a person access to an organization. Access depends on this, not on the account role.

    Editors manage opportunities. Owners also manage the profile and the people.
    """

    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, related_name="members")
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="memberships"
    )
    role = models.CharField(max_length=20, choices=MemberRole.choices, default=MemberRole.EDITOR)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]
        constraints = [
            models.UniqueConstraint(fields=["organization", "user"], name="member_unique")
        ]

    def __str__(self):
        return f"{self.user} in {self.organization}"

    @property
    def is_owner(self):
        return self.role == MemberRole.OWNER


class OrganizationInvitation(models.Model):
    """Accepted by logging in with the invited address. Accounts have confirmed addresses,
    so no secret link is needed."""

    organization = models.ForeignKey(
        Organization, on_delete=models.CASCADE, related_name="invitations"
    )
    email = models.EmailField(db_index=True)
    role = models.CharField(max_length=20, choices=MemberRole.choices, default=MemberRole.EDITOR)
    invited_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name="+"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]
        constraints = [
            models.UniqueConstraint(fields=["organization", "email"], name="invitation_unique")
        ]

    def __str__(self):
        return f"{self.email} to {self.organization}"
