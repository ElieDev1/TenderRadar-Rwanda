class RoleAdminMixin:
    """Let every administrator manage this model, without per-user permission setup.

    Django admin itself is only reachable by users whose role is ADMIN.
    """

    def _allowed(self, request):
        return request.user.is_active and request.user.is_staff

    def has_module_permission(self, request):
        return self._allowed(request)

    def has_view_permission(self, request, obj=None):
        return self._allowed(request)

    def has_add_permission(self, request, obj=None):
        return self._allowed(request)

    def has_change_permission(self, request, obj=None):
        return self._allowed(request)

    def has_delete_permission(self, request, obj=None):
        return self._allowed(request)


class AuditedAdminMixin(RoleAdminMixin):
    """Also write creations, edits and deletions to the audit log."""

    def save_model(self, request, obj, form, change):
        super().save_model(request, obj, form, change)
        self._record(request, obj, "updated" if change else "created", fields=form.changed_data)

    def delete_model(self, request, obj):
        self._record(request, obj, "deleted", label=str(obj))
        super().delete_model(request, obj)

    def delete_queryset(self, request, queryset):
        for obj in queryset:
            self._record(request, obj, "deleted", label=str(obj))
        super().delete_queryset(request, queryset)

    def _record(self, request, obj, verb, **metadata):
        from apps.audit.services import record

        record(f"admin.{obj._meta.model_name}_{verb}", target=obj, request=request, **metadata)
