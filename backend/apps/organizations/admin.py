from django.contrib import admin

from apps.common.admin import AuditedAdminMixin

from .models import Organization


@admin.register(Organization)
class OrganizationAdmin(AuditedAdminMixin, admin.ModelAdmin):
    list_display = ["name", "organization_type", "country", "verification_status"]
    list_filter = ["organization_type", "verification_status", "country"]
    search_fields = ["name"]
    readonly_fields = ["slug", "created_at", "updated_at"]
