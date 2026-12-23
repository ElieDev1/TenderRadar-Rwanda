from rest_framework import serializers

from apps.organizations.models import Organization, VerificationStatus

from .models import Category, Opportunity, OpportunityAttachment


class OrganizationSummarySerializer(serializers.ModelSerializer):
    is_verified = serializers.SerializerMethodField()

    class Meta:
        model = Organization
        fields = ["name", "slug", "organization_type", "is_verified"]

    def get_is_verified(self, obj) -> bool:
        return obj.verification_status == VerificationStatus.VERIFIED


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["name", "slug"]


class AttachmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = OpportunityAttachment
        fields = ["id", "original_name", "content_type", "size"]


class OpportunityListSerializer(serializers.ModelSerializer):
    organization = OrganizationSummarySerializer()
    category = CategorySerializer()
    is_verified = serializers.SerializerMethodField()

    class Meta:
        model = Opportunity
        fields = [
            "slug", "title", "kind", "category", "organization", "scope", "country", "location",
            "deadline_at", "deadline_has_time", "is_open", "is_verified", "value_min", "value_max",
            "currency", "published_at",
        ]  # fmt: skip

    def get_is_verified(self, obj) -> bool:
        return obj.verification_status == VerificationStatus.VERIFIED


class OpportunityDetailSerializer(OpportunityListSerializer):
    attachments = AttachmentSerializer(many=True)

    class Meta(OpportunityListSerializer.Meta):
        fields = [
            *OpportunityListSerializer.Meta.fields,
            "description", "open_to", "eligibility", "requirements", "application_instructions",
            "contact_information", "issued_on", "source_url", "is_organization_submission",
            "attachments", "updated_at",
        ]  # fmt: skip


class OpportunityQuerySerializer(serializers.Serializer):
    """Validates the search parameters of the public list."""

    q = serializers.CharField(required=False, allow_blank=True, max_length=200)
    kind = serializers.MultipleChoiceField(choices=Opportunity.Kind.choices, required=False)
    category = serializers.SlugField(required=False)
    organization = serializers.SlugField(required=False)
    organization_type = serializers.ChoiceField(choices=Organization.Type.choices, required=False)
    country = serializers.RegexField(r"^[A-Z]{2}$", required=False)
    scope = serializers.ChoiceField(choices=Opportunity.Scope.choices, required=False)
    open_to = serializers.ChoiceField(choices=Opportunity.Applicant.choices, required=False)
    verified = serializers.BooleanField(required=False, default=False)
    closing_within = serializers.IntegerField(required=False, min_value=1, max_value=365)
    published_within = serializers.IntegerField(required=False, min_value=1, max_value=365)
    include_closed = serializers.BooleanField(required=False, default=False)
    ordering = serializers.ChoiceField(choices=["deadline", "newest", "relevance"], required=False)
