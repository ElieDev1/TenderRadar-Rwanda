from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.db.models import Count, Q
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.generics import get_object_or_404
from rest_framework.parsers import MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.throttling import InvitationThrottle, OrganizationCreateThrottle
from apps.opportunities.files import validate_document
from apps.opportunities.models import Opportunity, OpportunityAttachment
from apps.opportunities.serializers import AttachmentSerializer
from apps.opportunities.services import change_status
from apps.opportunities.views import OpportunityPagination

from . import services
from .models import Organization, OrganizationInvitation, OrganizationMember
from .serializers import (
    InvitationSerializer,
    MemberSerializer,
    MembershipSerializer,
    OrganizationSerializer,
    PublicOrganizationSerializer,
    SubmissionListSerializer,
    SubmissionSerializer,
)

MAX_ATTACHMENTS = 10


def as_api_error(exc):
    return ValidationError(exc.message_dict if hasattr(exc, "error_dict") else exc.messages)


# Public


class PublicOrganizationMixin:
    permission_classes = [AllowAny]
    serializer_class = PublicOrganizationSerializer

    def get_queryset(self):
        is_open = Q(opportunities__status=Opportunity.Status.PUBLISHED) & (
            Q(opportunities__deadline_at__isnull=True)
            | Q(opportunities__deadline_at__gt=timezone.now())
        )
        return Organization.objects.public().annotate(
            open_count=Count("opportunities", filter=is_open)
        )


class PublicOrganizationListView(PublicOrganizationMixin, generics.ListAPIView):
    pagination_class = OpportunityPagination

    def get_queryset(self):
        queryset = super().get_queryset().order_by("name", "id")
        text = self.request.query_params.get("q", "").strip()[:200]
        return queryset.filter(name__icontains=text) if text else queryset


class PublicOrganizationDetailView(PublicOrganizationMixin, generics.RetrieveAPIView):
    lookup_field = "slug"


# For members


class MemberView(APIView):
    """Base for one organization. People outside it get a 404, as if it did not exist."""

    owner_only = False

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        self.membership = get_object_or_404(
            OrganizationMember.objects.select_related("organization"),
            user=request.user,
            organization__slug=kwargs["slug"],
        )
        self.organization = self.membership.organization
        if self.owner_only and not self.membership.is_owner:
            raise PermissionDenied("Only an owner of the organization can do this.")


class MyOrganizationsView(APIView):
    def get_throttles(self):
        return [OrganizationCreateThrottle()] if self.request.method == "POST" else []

    def get(self, request):
        memberships = request.user.memberships.select_related("organization")
        invitations = OrganizationInvitation.objects.filter(
            email=request.user.email
        ).select_related("organization")
        return Response(
            {
                "memberships": MembershipSerializer(memberships, many=True).data,
                "invitations": InvitationSerializer(invitations, many=True).data,
            }
        )

    def post(self, request):
        serializer = OrganizationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            organization = services.create_organization(
                request.user, request=request, **serializer.validated_data
            )
        except DjangoValidationError as exc:
            raise as_api_error(exc) from exc
        return Response(OrganizationSerializer(organization).data, status=201)


class MyOrganizationView(MemberView):
    def get(self, request, slug):
        return Response(MembershipSerializer(self.membership).data)

    def patch(self, request, slug):
        if not self.membership.is_owner:
            raise PermissionDenied("Only an owner of the organization can do this.")
        serializer = OrganizationSerializer(self.organization, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class PeopleView(MemberView):
    def get(self, request, slug):
        members = self.organization.members.select_related("user")
        data = {"members": MemberSerializer(members, many=True, context={"request": request}).data}
        if self.membership.is_owner:
            data["invitations"] = InvitationSerializer(
                self.organization.invitations.select_related("organization"), many=True
            ).data
        return Response(data)


class MemberDetailView(MemberView):
    def get_member(self, pk):
        return get_object_or_404(self.organization.members.select_related("user"), pk=pk)

    def patch(self, request, slug, pk):
        if not self.membership.is_owner:
            raise PermissionDenied("Only an owner of the organization can do this.")
        serializer = MemberSerializer(self.get_member(pk), data=request.data)
        serializer.is_valid(raise_exception=True)
        return self._run(
            services.change_member_role, serializer.instance,
            serializer.validated_data.get("role", serializer.instance.role),
        )  # fmt: skip

    def delete(self, request, slug, pk):
        member = self.get_member(pk)
        if not self.membership.is_owner and member != self.membership:  # Anyone may leave.
            raise PermissionDenied("Only an owner of the organization can do this.")
        return self._run(services.remove_member, member)

    def _run(self, service, *args):
        try:
            service(*args, actor=self.request.user, request=self.request)
        except DjangoValidationError as exc:
            raise as_api_error(exc) from exc
        return Response(status=status.HTTP_204_NO_CONTENT)


class InvitationListView(MemberView):
    owner_only = True
    throttle_classes = [InvitationThrottle]

    def post(self, request, slug):
        serializer = InvitationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            services.invite(
                self.organization,
                email=serializer.validated_data["email"],
                role=serializer.validated_data.get("role", "editor"),
                actor=request.user,
                request=request,
            )
        except DjangoValidationError as exc:
            raise as_api_error(exc) from exc
        return Response(status=status.HTTP_201_CREATED)


class InvitationDetailView(MemberView):
    owner_only = True

    def delete(self, request, slug, pk):
        get_object_or_404(self.organization.invitations, pk=pk).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class MyInvitationView(APIView):
    """Accept (POST) or decline (DELETE) an invitation sent to your own address."""

    def get_object(self):
        return get_object_or_404(
            OrganizationInvitation.objects.select_related("organization"),
            pk=self.kwargs["pk"],
            email=self.request.user.email,
        )

    def post(self, request, pk):
        member = services.accept_invitation(self.get_object(), request.user, request)
        return Response({"slug": member.organization.slug})

    def delete(self, request, pk):
        self.get_object().delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# Opportunities submitted by an organization

EDITABLE = (Opportunity.Status.DRAFT, Opportunity.Status.REJECTED)


def submissions_of(organization):
    """Leaves out notices our own staff collected about the organization."""
    return organization.opportunities.filter(is_organization_submission=True)


class SubmissionListView(MemberView):
    def get(self, request, slug):
        paginator = OpportunityPagination()
        queryset = submissions_of(self.organization).order_by("-updated_at", "-id")
        page = paginator.paginate_queryset(queryset, request, view=self)
        return paginator.get_paginated_response(SubmissionListSerializer(page, many=True).data)

    def post(self, request, slug):
        serializer = SubmissionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(
            organization=self.organization,
            created_by=request.user,
            is_organization_submission=True,
        )
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class SubmissionView(MemberView):
    def get_opportunity(self, *, for_edit=False):
        queryset = submissions_of(self.organization)
        if for_edit:
            queryset = queryset.select_for_update(of=("self",))
        opportunity = get_object_or_404(queryset, slug=self.kwargs["opportunity"])
        if for_edit and opportunity.status not in EDITABLE:
            # Published text was approved by a moderator and must not change afterwards.
            raise PermissionDenied("Only drafts and rejected opportunities can be edited.")
        return opportunity


class SubmissionDetailView(SubmissionView):
    def get(self, request, **kwargs):
        return Response(SubmissionSerializer(self.get_opportunity()).data)

    @transaction.atomic
    def patch(self, request, **kwargs):
        serializer = SubmissionSerializer(
            self.get_opportunity(for_edit=True), data=request.data, partial=True
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    @transaction.atomic
    def delete(self, request, **kwargs):
        self.get_opportunity(for_edit=True).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class SubmissionStatusView(SubmissionView):
    ACTIONS = {
        "submit": Opportunity.Status.PENDING,
        "withdraw": Opportunity.Status.DRAFT,
        "take-down": Opportunity.Status.ARCHIVED,
    }

    def post(self, request, action, **kwargs):
        opportunity = self.get_opportunity()
        if action == "take-down" and opportunity.status != Opportunity.Status.PUBLISHED:
            raise PermissionDenied("Only published opportunities can be taken down.")
        try:
            change_status(opportunity, self.ACTIONS[action], actor=request.user, request=request)
        except DjangoValidationError as exc:
            raise as_api_error(exc) from exc
        return Response(status=status.HTTP_204_NO_CONTENT)


class SubmissionAttachmentsView(SubmissionView):
    parser_classes = [MultiPartParser]

    @transaction.atomic
    def post(self, request, **kwargs):
        opportunity = self.get_opportunity(for_edit=True)
        file = request.FILES.get("file")
        if file is None:
            raise ValidationError({"file": ["Choose a file."]})
        if opportunity.attachments.count() >= MAX_ATTACHMENTS:
            raise ValidationError({"file": [f"You can add up to {MAX_ATTACHMENTS} files."]})
        try:
            validate_document(file)
        except DjangoValidationError as exc:
            raise ValidationError({"file": exc.messages}) from exc
        attachment = OpportunityAttachment.objects.create(opportunity=opportunity, file=file)
        return Response(AttachmentSerializer(attachment).data, status=status.HTTP_201_CREATED)


class SubmissionAttachmentView(SubmissionView):
    @transaction.atomic
    def delete(self, request, pk, **kwargs):
        attachment = get_object_or_404(self.get_opportunity(for_edit=True).attachments, pk=pk)
        attachment.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
