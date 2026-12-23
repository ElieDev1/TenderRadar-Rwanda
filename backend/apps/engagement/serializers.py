from rest_framework import serializers

from apps.opportunities.models import Category, Opportunity
from apps.opportunities.serializers import OpportunityQuerySerializer

from .models import Notification, OpportunityAlert, Preferences

# Search parameters that describe what to find, rather than how to show it.
ALERT_FILTERS = {
    "q", "kind", "category", "organization", "organization_type", "country", "scope", "open_to",
    "verified",
}  # fmt: skip


class PreferencesSerializer(serializers.ModelSerializer):
    kinds = serializers.ListField(
        child=serializers.ChoiceField(choices=Opportunity.Kind.choices), required=False
    )
    categories = serializers.SlugRelatedField(
        slug_field="slug", many=True, queryset=Category.objects.all(), required=False
    )

    class Meta:
        model = Preferences
        fields = [
            "kinds", "categories", "applicant_type", "country",
            "notify_deadlines", "notify_matches", "notify_submissions",
        ]  # fmt: skip

    def validate_kinds(self, value):
        return list(dict.fromkeys(value))


class AlertSerializer(serializers.ModelSerializer):
    class Meta:
        model = OpportunityAlert
        fields = ["id", "name", "filters", "frequency", "is_active", "created_at"]
        read_only_fields = ["created_at"]

    def validate_filters(self, value):
        if not isinstance(value, dict):
            raise serializers.ValidationError("Send the filters as an object.")
        chosen = {k: v for k, v in value.items() if k in ALERT_FILTERS and v not in ("", [], None)}
        if not chosen:
            raise serializers.ValidationError("Choose at least one filter for the alert.")
        if isinstance(chosen.get("kind"), str):
            chosen["kind"] = [chosen["kind"]]
        query = OpportunityQuerySerializer(data=chosen)
        if not query.is_valid():
            raise serializers.ValidationError("One of the filters is not valid.")
        clean = {k: v for k, v in query.validated_data.items() if k in chosen and v}
        if "kind" in clean:
            clean["kind"] = sorted(clean["kind"])
        return clean


class NotificationSerializer(serializers.ModelSerializer):
    is_read = serializers.SerializerMethodField()

    class Meta:
        model = Notification
        fields = ["id", "kind", "title", "body", "path", "is_read", "created_at"]

    def get_is_read(self, obj) -> bool:
        return obj.read_at is not None


class MarkReadSerializer(serializers.Serializer):
    ids = serializers.ListField(child=serializers.IntegerField(), required=False, max_length=100)
