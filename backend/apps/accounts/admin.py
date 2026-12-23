from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as DjangoUserAdmin

from apps.audit.services import record

from .models import User


@admin.register(User)
class UserAdmin(DjangoUserAdmin):
    ordering = ["-created_at"]
    list_display = ["email", "full_name", "role", "is_active", "email_verified_at", "created_at"]
    list_filter = ["role", "is_active"]
    search_fields = ["email", "full_name"]
    readonly_fields = ["last_login", "created_at", "updated_at"]
    fieldsets = [
        (None, {"fields": ["email", "full_name", "password"]}),
        ("Access", {"fields": ["role", "is_active", "is_superuser", "groups"]}),
        ("Dates", {"fields": ["email_verified_at", "last_login", "created_at", "updated_at"]}),
    ]
    add_fieldsets = [
        (
            None,
            {"fields": ["email", "full_name", "role", "usable_password", "password1", "password2"]},
        ),
    ]

    def get_readonly_fields(self, request, obj=None):
        # Only superusers may grant access; other staff would otherwise promote themselves.
        fields = super().get_readonly_fields(request, obj)
        if request.user.is_superuser:
            return fields
        return [*fields, "role", "is_superuser", "groups"]

    def save_model(self, request, obj, form, change):
        super().save_model(request, obj, form, change)
        # Field names, plus the new values of access fields only.
        access = {
            f: getattr(obj, f)
            for f in ("role", "is_active", "is_superuser")
            if f in form.changed_data
        }
        record(
            "admin.user_updated" if change else "admin.user_created",
            target=obj,
            request=request,
            changed=[f for f in form.changed_data if not f.startswith("password")],
            access=access,
        )
