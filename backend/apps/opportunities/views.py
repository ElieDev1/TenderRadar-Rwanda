from django.conf import settings
from django.db.models import Q
from django.http import FileResponse, HttpResponseRedirect
from django.utils.http import content_disposition_header
from rest_framework import generics
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Opportunity, OpportunityAttachment
from .selectors import filter_options, search_opportunities
from .serializers import (
    OpportunityDetailSerializer,
    OpportunityListSerializer,
    OpportunityQuerySerializer,
)


class OpportunityPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 50


class OpportunityListView(generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = OpportunityListSerializer
    pagination_class = OpportunityPagination

    def get_queryset(self):
        query = OpportunityQuerySerializer(data=self.request.query_params)
        query.is_valid(raise_exception=True)
        return search_opportunities(query.validated_data)


class OpportunityDetailView(generics.RetrieveAPIView):
    permission_classes = [AllowAny]
    serializer_class = OpportunityDetailSerializer
    lookup_field = "slug"
    queryset = (
        Opportunity.objects.public()
        .select_related("organization", "category")
        .prefetch_related("attachments")
    )


class FilterOptionsView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        return Response(filter_options())


class AttachmentDownloadView(APIView):
    """Files on public opportunities are open to all. Others are limited to administrators and to
    members of the organization that submitted them."""

    permission_classes = [AllowAny]

    def get(self, request, slug, pk):
        opportunities = Opportunity.objects.all()
        if not request.user.is_authenticated:
            opportunities = opportunities.public()
        elif not request.user.is_staff:
            own = Q(is_organization_submission=True, organization__members__user=request.user)
            opportunities = opportunities.public().distinct() | opportunities.filter(own).distinct()
        attachment = generics.get_object_or_404(
            OpportunityAttachment, pk=pk, opportunity__in=opportunities.filter(slug=slug)
        )
        if settings.R2_BUCKET:
            # A signed link that expires in minutes; the file does not pass through Django.
            url = attachment.file.storage.url(
                attachment.file.name,
                parameters={
                    "ResponseContentDisposition": content_disposition_header(
                        True, attachment.original_name
                    ),
                    "ResponseContentType": attachment.content_type,
                },
            )
            return HttpResponseRedirect(url)
        return FileResponse(
            attachment.file.open("rb"),
            as_attachment=True,
            filename=attachment.original_name,
            content_type=attachment.content_type,
        )
