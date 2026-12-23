from django.contrib import admin

from apps.common.admin import AuditedAdminMixin, RoleAdminMixin

from .models import Organization, OrganizationMember


class MemberInline(RoleAdminMixin, admin.TabularInline):
    model = OrganizationMember
    extra = 0
    raw_id_fields = ["user"]


@admin.register(Organization)
class OrganizationAdmin(AuditedAdminMixin, admin.ModelAdmin):
    list_display = ["name", "organization_type", "country", "verification_status"]
    list_filter = ["organization_type", "verification_status", "country"]
    search_fields = ["name"]
    readonly_fields = ["slug", "created_at", "updated_at"]
    inlines = [MemberInline]
