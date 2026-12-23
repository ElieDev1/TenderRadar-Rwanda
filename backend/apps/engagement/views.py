from datetime import timedelta

from django.http import JsonResponse
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.entitlements import limits_for
from apps.accounts.serializers import UserSerializer
from apps.accounts.views import InvalidLink
from apps.common.throttling import AuthIPThrottle
from apps.opportunities.models import Opportunity
from apps.opportunities.serializers import OpportunityListSerializer
from apps.opportunities.views import OpportunityPagination

from . import services
from .models import OpportunityView, SavedOpportunity
from .serializers import (
    AlertSerializer,
    MarkReadSerializer,
    NotificationSerializer,
    PreferencesSerializer,
)


def _public_opportunities():
    return Opportunity.objects.public().select_related("organization", "category")


def _saved(user):
    return _public_opportunities().filter(saved_by__user=user)


class DashboardView(APIView):
    def get(self, request):
        user, now = request.user, timezone.now()
        deadlines = (
            _saved(user)
            .filter(
                status=Opportunity.Status.PUBLISHED,
                deadline_at__gt=now,
                deadline_at__lte=now + timedelta(days=30),
            )
            .order_by("deadline_at")
        )
        viewed = _public_opportunities().filter(pk__in=user.views.values("opportunity"))
        order = list(
            user.views.filter(opportunity__in=viewed).values_list("opportunity", flat=True)[:5]
        )
        by_id = viewed.in_bulk(order)
        preferences = services.preferences_for(user)

        def listing(items):
            return OpportunityListSerializer(items, many=True).data

        return Response(
            {
                "counts": {
                    "saved": _saved(user).count(),
                    "closing_soon": deadlines.count(),
                    "active_alerts": user.alerts.filter(is_active=True).count(),
                    "unread_notifications": user.notifications.filter(read_at__isnull=True).count(),
                },
                "has_interests": bool(preferences.kinds) or preferences.categories.exists(),
                "deadlines": listing(deadlines[:5]),
                "recommended": listing(services.recommend(user)),
                "recently_viewed": listing([by_id[pk] for pk in order]),
            }
        )


class SavedListView(generics.ListAPIView):
    serializer_class = OpportunityListSerializer
    pagination_class = OpportunityPagination

    def get_queryset(self):
        return _saved(self.request.user).order_by("-saved_by__created_at", "-id")


class SavedDetailView(APIView):
    def get(self, request, slug):
        return Response({"saved": _saved(request.user).filter(slug=slug).exists()})

    def put(self, request, slug):
        opportunity = generics.get_object_or_404(_public_opportunities(), slug=slug)
        saved = request.user.saved
        limit = limits_for(request.user).saved_opportunities
        if not saved.filter(opportunity=opportunity).exists() and saved.count() >= limit:
            raise ValidationError(f"You can save up to {limit} opportunities. Remove some first.")
        SavedOpportunity.objects.get_or_create(user=request.user, opportunity=opportunity)
        return Response(status=status.HTTP_204_NO_CONTENT)

    def delete(self, request, slug):
        request.user.saved.filter(opportunity__slug=slug).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class RecordViewView(APIView):
    def post(self, request, slug):
        opportunity = generics.get_object_or_404(_public_opportunities(), slug=slug)
        OpportunityView.objects.update_or_create(
            user=request.user, opportunity=opportunity, defaults={"viewed_at": timezone.now()}
        )
        return Response(status=status.HTTP_204_NO_CONTENT)


class AlertListView(generics.ListCreateAPIView):
    serializer_class = AlertSerializer

    def get_queryset(self):
        return self.request.user.alerts.all()

    def perform_create(self, serializer):
        limit = limits_for(self.request.user).alerts
        if self.request.user.alerts.count() >= limit:
            raise ValidationError(f"You can have up to {limit} alerts. Delete one first.")
        serializer.save(user=self.request.user, last_checked_at=timezone.now())


class AlertDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = AlertSerializer
    http_method_names = ["get", "patch", "delete"]

    def get_queryset(self):
        return self.request.user.alerts.all()

    def perform_update(self, serializer):
        resumed = serializer.validated_data.get("is_active") and not serializer.instance.is_active
        # Do not send everything published while the alert was off.
        serializer.save(**({"last_checked_at": timezone.now()} if resumed else {}))


class NotificationListView(generics.ListAPIView):
    serializer_class = NotificationSerializer
    pagination_class = OpportunityPagination

    def get_queryset(self):
        return self.request.user.notifications.all()


class NotificationReadView(APIView):
    def get(self, request):
        return Response({"unread": request.user.notifications.filter(read_at=None).count()})

    def post(self, request):
        serializer = MarkReadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        services.mark_read(request.user, serializer.validated_data.get("ids"))
        return Response(status=status.HTTP_204_NO_CONTENT)


class PreferencesView(generics.RetrieveUpdateAPIView):
    serializer_class = PreferencesSerializer
    http_method_names = ["get", "patch"]

    def get_object(self):
        return services.preferences_for(self.request.user)


class UnsubscribeView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [AuthIPThrottle]

    def post(self, request):
        token = request.data.get("token") if isinstance(request.data, dict) else None
        if not isinstance(token, str) or not services.unsubscribe(token):
            raise InvalidLink
        return Response(status=status.HTTP_204_NO_CONTENT)


class ExportView(APIView):
    """Everything we hold about the person, in a file they can keep."""

    def get(self, request):
        user = request.user
        data = {
            "account": UserSerializer(user).data,
            "preferences": PreferencesSerializer(services.preferences_for(user)).data,
            "saved": list(user.saved.values("opportunity__title", "opportunity__slug",
                                            "created_at")),
            "viewed": list(user.views.values("opportunity__title", "opportunity__slug",
                                             "viewed_at")),
            "alerts": AlertSerializer(user.alerts.all(), many=True).data,
            "notifications": NotificationSerializer(user.notifications.all(), many=True).data,
            "organizations": list(user.memberships.values("organization__name", "role")),
            "security_log": list(user.audit_entries.values("action", "ip_address", "created_at")),
        }  # fmt: skip
        response = JsonResponse(data, json_dumps_params={"indent": 2})
        response["Content-Disposition"] = 'attachment; filename="tenderradar-data.json"'
        return response
