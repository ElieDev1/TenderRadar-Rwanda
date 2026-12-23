from django.contrib import admin

from apps.common.admin import RoleAdminMixin

from .models import ContactMessage


@admin.register(ContactMessage)
class ContactMessageAdmin(RoleAdminMixin, admin.ModelAdmin):
    list_display = ["name", "email", "is_handled", "created_at"]
    list_filter = ["is_handled"]
    readonly_fields = ["name", "email", "message", "created_at"]

    def has_add_permission(self, request, obj=None):
        return False
