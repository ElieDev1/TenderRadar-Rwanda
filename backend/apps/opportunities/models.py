from django.conf import settings
from django.contrib.postgres.fields import ArrayField
from django.contrib.postgres.indexes import GinIndex
from django.contrib.postgres.search import SearchVector, SearchVectorField
from django.db import models, transaction
from django.db.models import Q
from django.db.models.signals import post_delete
from django.dispatch import receiver
from django.utils import timezone

from apps.common.fields import CountryField, unique_slug
from apps.organizations.models import Organization, VerificationStatus

from .files import attachment_path, sha256_of, sniff_content_type, validate_document


class Category(models.Model):
    """Field of work, such as construction or health. Administrators manage the list."""

    name = models.CharField(max_length=80, unique=True)
    slug = models.SlugField(max_length=80, unique=True)

    class Meta:
        ordering = ["name"]
        verbose_name_plural = "categories"

    def __str__(self):
        return self.name


class OpportunityQuerySet(models.QuerySet):
    def public(self):
        """Everything a visitor may open, including opportunities that have closed."""
        return self.filter(status__in=[Opportunity.Status.PUBLISHED, Opportunity.Status.EXPIRED])

    def open(self):
        """Published and not past the deadline. Does not rely on any scheduled job."""
        return self.filter(status=Opportunity.Status.PUBLISHED).filter(
            Q(deadline_at__isnull=True) | Q(deadline_at__gt=timezone.now())
        )


class Opportunity(models.Model):
    """One notice. Blank or null always means the source did not state it."""

    # What it is. Adding a kind needs one line here and no change to stored data.
    class Kind(models.TextChoices):
        TENDER = "tender", "Tender"
        JOB = "job", "Job"
        INTERNSHIP = "internship", "Internship"
        SCHOLARSHIP = "scholarship", "Scholarship"
        GRANT = "grant", "Grant or funding"
        FELLOWSHIP = "fellowship", "Fellowship"
        COMPETITION = "competition", "Competition"
        BUSINESS = "business", "Business opportunity"

    class Scope(models.TextChoices):
        NATIONAL = "national", "National"
        INTERNATIONAL = "international", "International"

    class Applicant(models.TextChoices):
        INDIVIDUAL = "individual", "Individuals"
        STUDENT = "student", "Students"
        COMPANY = "company", "Companies"
        NGO = "ngo", "NGOs"
        INSTITUTION = "institution", "Institutions"

    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        PENDING = "pending", "Pending review"
        PUBLISHED = "published", "Published"
        REJECTED = "rejected", "Rejected"
        EXPIRED = "expired", "Expired"
        ARCHIVED = "archived", "Archived"

    title = models.CharField(max_length=300)
    slug = models.SlugField(max_length=100, unique=True, editable=False)
    kind = models.CharField(max_length=30, choices=Kind.choices)
    category = models.ForeignKey(
        Category, null=True, blank=True, on_delete=models.PROTECT, related_name="opportunities"
    )
    organization = models.ForeignKey(
        Organization, on_delete=models.PROTECT, related_name="opportunities"
    )
    scope = models.CharField(
        max_length=20, choices=Scope.choices, blank=True, help_text="Leave empty if not stated."
    )
    country = CountryField()
    location = models.CharField(max_length=200, blank=True)

    description = models.TextField()
    open_to = ArrayField(
        models.CharField(max_length=20, choices=Applicant.choices),
        default=list,
        blank=True,
        help_text="Who may apply. Leave empty if not stated.",
    )
    eligibility = models.TextField(blank=True)
    requirements = models.TextField(blank=True)
    application_instructions = models.TextField(blank=True)
    contact_information = models.TextField(blank=True)

    issued_on = models.DateField(
        null=True, blank=True, help_text="Date the organization issued the notice."
    )
    deadline_at = models.DateTimeField(
        "deadline", null=True, blank=True, help_text="Kigali time. Leave empty if not stated."
    )
    deadline_has_time = models.BooleanField(
        "deadline includes a time",
        default=True,
        help_text="Untick if the notice gives only a date, and enter 23:59 as the time.",
    )

    value_min = models.DecimalField(max_digits=18, decimal_places=2, null=True, blank=True)
    value_max = models.DecimalField(max_digits=18, decimal_places=2, null=True, blank=True)
    currency = models.CharField(max_length=3, blank=True, help_text="For example RWF or USD.")

    source_url = models.URLField("original notice URL", max_length=1000, blank=True)
    is_organization_submission = models.BooleanField(
        default=False, help_text="The organization itself gave us this notice."
    )

    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.DRAFT, editable=False
    )
    verification_status = models.CharField(
        max_length=20, choices=VerificationStatus.choices, default=VerificationStatus.UNVERIFIED
    )
    review_note = models.TextField(
        blank=True,
        help_text="Required when rejecting. The submitting organization can read it.",
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        editable=False,
        on_delete=models.SET_NULL,
        related_name="created_opportunities",
    )
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        editable=False,
        on_delete=models.SET_NULL,
        related_name="reviewed_opportunities",
    )
    published_at = models.DateTimeField(null=True, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    search_vector = models.GeneratedField(
        expression=(
            SearchVector("title", weight="A", config="english")
            + SearchVector("description", weight="B", config="english")
            + SearchVector("requirements", weight="C", config="english")
        ),
        output_field=SearchVectorField(),
        db_persist=True,
    )

    objects = OpportunityQuerySet.as_manager()

    class Meta:
        ordering = ["-created_at"]
        verbose_name_plural = "opportunities"
        indexes = [
            GinIndex(fields=["search_vector"], name="opp_search_idx"),
            GinIndex(fields=["open_to"], name="opp_open_to_idx"),
            models.Index(
                fields=["deadline_at", "id"],
                name="opp_deadline_idx",
                condition=Q(status="published"),
            ),
            models.Index(
                fields=["-published_at", "-id"],
                name="opp_newest_idx",
                condition=Q(status="published"),
            ),
            models.Index(
                fields=["kind", "deadline_at"],
                name="opp_kind_deadline_idx",
                condition=Q(status="published"),
            ),
            models.Index(fields=["status", "-created_at"], name="opp_status_idx"),
        ]
        constraints = [
            models.CheckConstraint(
                name="opp_public_has_provenance",
                condition=~Q(status__in=["published", "expired"])
                | ~Q(source_url="")
                | Q(is_organization_submission=True),
                violation_error_message="Add the original notice URL, or mark it as an "
                "organization submission.",
            ),
            models.CheckConstraint(
                name="opp_public_has_date",
                condition=~Q(status__in=["published", "expired"]) | Q(published_at__isnull=False),
            ),
            models.CheckConstraint(
                name="opp_value_range",
                condition=Q(value_min__isnull=True)
                | Q(value_max__isnull=True)
                | Q(value_min__lte=models.F("value_max")),
                violation_error_message="The minimum value is higher than the maximum.",
            ),
            models.CheckConstraint(
                name="opp_value_has_currency",
                condition=Q(value_min__isnull=True, value_max__isnull=True)
                | Q(currency__regex=r"^[A-Z]{3}$"),
                violation_error_message="Add a three-letter currency code for the value.",
            ),
        ]

    def __str__(self):
        return self.title

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = unique_slug(self.title)
        super().save(*args, **kwargs)

    @property
    def is_open(self):
        return self.status == self.Status.PUBLISHED and (
            self.deadline_at is None or self.deadline_at > timezone.now()
        )


class OpportunityAttachment(models.Model):
    opportunity = models.ForeignKey(
        Opportunity, on_delete=models.CASCADE, related_name="attachments"
    )
    file = models.FileField(upload_to=attachment_path, validators=[validate_document])
    original_name = models.CharField(max_length=255, editable=False)
    content_type = models.CharField(max_length=100, editable=False)
    size = models.PositiveIntegerField(editable=False)
    sha256 = models.CharField(max_length=64, editable=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return self.original_name

    def save(self, *args, **kwargs):
        if self.file and not self.file._committed:  # A new upload.
            self.original_name = self.file.name.replace("\\", "/").rsplit("/", 1)[-1][-255:]
            self.size = self.file.size
            self.content_type = sniff_content_type(self.file)
            self.sha256 = sha256_of(self.file)
        super().save(*args, **kwargs)


@receiver(post_delete, sender=OpportunityAttachment)
def delete_stored_file(sender, instance, **kwargs):
    """Django keeps the file when a row is deleted. Remove it once the deletion is final."""
    storage, name = instance.file.storage, instance.file.name
    transaction.on_commit(lambda: storage.delete(name))
