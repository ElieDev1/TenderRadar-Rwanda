from django.utils import timezone
from rest_framework import serializers

from apps.opportunities.models import Category, Opportunity
from apps.opportunities.serializers import AttachmentSerializer

from .models import Organization, OrganizationInvitation, OrganizationMember, VerificationStatus


class PublicOrganizationSerializer(serializers.ModelSerializer):
    is_verified = serializers.SerializerMethodField()
    open_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Organization
        fields = [
            "name", "slug", "organization_type", "country", "description", "website",
            "contact_email", "contact_phone", "is_verified", "open_count",
        ]  # fmt: skip

    def get_is_verified(self, obj) -> bool:
        return obj.verification_status == VerificationStatus.VERIFIED


class OrganizationSerializer(serializers.ModelSerializer):
    """For members. The name, type and country are what we verify, so they are fixed."""

    class Meta:
        model = Organization
        fields = [
            "name", "slug", "organization_type", "country", "description", "website",
            "contact_email", "contact_phone", "verification_status",
        ]  # fmt: skip
        read_only_fields = ["slug", "verification_status"]
        validators = []  # The service reports duplicates with a clearer message.

    def get_fields(self):
        fields = super().get_fields()
        if self.instance is not None:
            for name in ("name", "organization_type", "country"):
                fields[name].read_only = True
        return fields


class MembershipSerializer(serializers.ModelSerializer):
    organization = OrganizationSerializer(read_only=True)

    class Meta:
        model = OrganizationMember
        fields = ["role", "organization"]


class MemberSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(source="user.email", read_only=True)
    full_name = serializers.CharField(source="user.full_name", read_only=True)
    is_you = serializers.SerializerMethodField()

    class Meta:
        model = OrganizationMember
        fields = ["id", "email", "full_name", "role", "is_you"]

    def get_is_you(self, obj) -> bool:
        return obj.user_id == self.context["request"].user.pk


class InvitationSerializer(serializers.ModelSerializer):
    organization_name = serializers.CharField(source="organization.name", read_only=True)

    class Meta:
        model = OrganizationInvitation
        fields = ["id", "email", "role", "organization_name", "created_at"]
        read_only_fields = ["created_at"]


class SubmissionListSerializer(serializers.ModelSerializer):
    class Meta:
        model = Opportunity
        fields = ["slug", "title", "kind", "status", "deadline_at", "deadline_has_time",
                  "review_note", "updated_at"]  # fmt: skip


class SubmissionSerializer(serializers.ModelSerializer):
    category = serializers.SlugRelatedField(
        slug_field="slug", queryset=Category.objects.all(), allow_null=True, required=False
    )
    open_to = serializers.ListField(
        child=serializers.ChoiceField(choices=Opportunity.Applicant.choices), required=False
    )
    attachments = AttachmentSerializer(many=True, read_only=True)

    class Meta:
        model = Opportunity
        fields = [
            "slug", "status", "review_note", "title", "kind", "category", "scope", "country",
            "location", "description", "open_to", "eligibility", "requirements",
            "application_instructions", "contact_information", "issued_on", "deadline_at",
            "deadline_has_time", "value_min", "value_max", "currency", "source_url",
            "attachments",
        ]  # fmt: skip
        read_only_fields = ["slug", "status", "review_note"]
        extra_kwargs = {"currency": {"max_length": 3}}

    def validate_open_to(self, value):
        return list(dict.fromkeys(value))

    def validate_currency(self, value):
        value = value.upper()
        if value and not (len(value) == 3 and value.isascii() and value.isalpha()):
            raise serializers.ValidationError("Use a three-letter code such as RWF.")
        return value

    def validate_deadline_at(self, value):
        if value and value <= timezone.now():
            raise serializers.ValidationError("The deadline has already passed.")
        return value

    def validate(self, attrs):
        def current(name):
            return attrs.get(name, getattr(self.instance, name, None))

        low, high = current("value_min"), current("value_max")
        for name in ("value_min", "value_max"):
            if attrs.get(name) is not None and attrs[name] < 0:
                raise serializers.ValidationError({name: ["Enter a positive amount."]})
        if low is not None and high is not None and low > high:
            raise serializers.ValidationError(
                {"value_max": ["This must not be lower than the minimum value."]}
            )
        if (low is not None or high is not None) and not current("currency"):
            raise serializers.ValidationError({"currency": ["Add the currency of the value."]})
        return attrs
