from django import forms
from django.contrib import admin, messages
from django.core.exceptions import ValidationError
from django.db import models
from django.http import HttpResponseRedirect
from django.urls import reverse
from django.utils import timezone
from django.utils.html import format_html

from apps.common.admin import AuditedAdminMixin, RoleAdminMixin

from .models import Category, Opportunity, OpportunityAttachment
from .services import allowed_transitions, change_status

S = Opportunity.Status
BUTTONS = {
    S.DRAFT: "Save and return to draft",
    S.PENDING: "Save and send to review",
    S.PUBLISHED: "Save and publish",
    S.REJECTED: "Save and reject",
    S.ARCHIVED: "Save and archive",
}


@admin.register(Category)
class CategoryAdmin(AuditedAdminMixin, admin.ModelAdmin):
    list_display = ["name", "slug"]
    search_fields = ["name"]
    prepopulated_fields = {"slug": ["name"]}


class AttachmentInline(RoleAdminMixin, admin.TabularInline):
    model = OpportunityAttachment
    extra = 1
    fields = ["file", "original_name", "size", "download"]
    readonly_fields = ["original_name", "size", "download"]
    # The default widget links to a public media URL, which does not exist here.
    formfield_overrides = {models.FileField: {"widget": forms.FileInput}}

    @admin.display(description="Download")
    def download(self, obj):
        if not obj.pk:
            return "-"
        url = reverse("opportunity-attachment", args=[obj.opportunity.slug, obj.pk])
        return format_html('<a href="{}">Download</a>', url)


class OpportunityForm(forms.ModelForm):
    open_to = forms.MultipleChoiceField(
        choices=Opportunity.Applicant.choices,
        required=False,
        widget=forms.CheckboxSelectMultiple,
        help_text=Opportunity._meta.get_field("open_to").help_text,
    )

    def clean(self):
        # Status is not a form field, so Django skips the matching database constraint here.
        data = super().clean()
        is_public = self.instance.status in (S.PUBLISHED, S.EXPIRED)
        if is_public and not (data.get("source_url") or data.get("is_organization_submission")):
            self.add_error("source_url", "A published opportunity must keep its source.")
        return data


class DeadlineFilter(admin.SimpleListFilter):
    title = "deadline"
    parameter_name = "deadline_state"

    def lookups(self, request, model_admin):
        return [("open", "Not passed"), ("passed", "Passed"), ("missing", "Not stated")]

    def queryset(self, request, queryset):
        now = timezone.now()
        lookup = {
            "open": {"deadline_at__gt": now},
            "passed": {"deadline_at__lte": now},
            "missing": {"deadline_at__isnull": True},
        }.get(self.value(), {})
        return queryset.filter(**lookup)


def _bulk_action(target, label):
    @admin.action(description=label)
    def action(modeladmin, request, queryset):
        done = 0
        for opportunity in queryset:
            try:
                change_status(opportunity, target, actor=request.user, request=request)
                done += 1
            except ValidationError as exc:
                modeladmin.message_user(
                    request, f"{opportunity}: {' '.join(exc.messages)}", messages.ERROR
                )
        if done:
            modeladmin.message_user(request, f"Changed: {done}.", messages.SUCCESS)

    action.__name__ = f"set_{target}"
    return action


@admin.register(Opportunity)
class OpportunityAdmin(AuditedAdminMixin, admin.ModelAdmin):
    form = OpportunityForm
    change_form_template = "admin/opportunities/opportunity/change_form.html"
    inlines = [AttachmentInline]
    actions = [
        _bulk_action(S.PUBLISHED, "Publish selected"),
        _bulk_action(S.ARCHIVED, "Archive selected"),
    ]
    list_display = ["title", "kind", "category", "organization", "status", "deadline_at"]
    list_filter = [
        "status", "kind", DeadlineFilter, "organization__organization_type", "category",
        "verification_status",
    ]  # fmt: skip
    list_select_related = ["organization", "category"]
    search_fields = ["title", "organization__name"]
    autocomplete_fields = ["organization", "category"]
    readonly_fields = ["status", "slug", "published_at", "created_by", "reviewed_by", "created_at"]
    fieldsets = [
        (None, {"fields": ["status", "title", "kind", "category", "organization"]}),
        ("Where", {"fields": ["country", "location", "scope"]}),
        ("Dates", {"fields": ["issued_on", "deadline_at", "deadline_has_time"]}),
        ("Content", {"fields": ["description", "open_to", "eligibility", "requirements",
                                "application_instructions", "contact_information"]}),
        ("Value", {"fields": [("value_min", "value_max", "currency")]}),
        ("Source and review", {"fields": ["source_url", "is_organization_submission",
                                          "verification_status", "review_note"]}),
        ("Record", {"classes": ["collapse"],
                    "fields": ["slug", "published_at", "created_by", "reviewed_by",
                               "created_at"]}),
    ]  # fmt: skip

    def save_model(self, request, obj, form, change):
        if not change:
            obj.created_by = request.user
        super().save_model(request, obj, form, change)

    def render_change_form(self, request, context, add=False, change=False, form_url="", obj=None):
        targets = allowed_transitions(obj or Opportunity())
        context["status_buttons"] = [(f"_status_{t.value}", BUTTONS[t]) for t in targets]
        return super().render_change_form(request, context, add, change, form_url, obj)

    def _apply_status_button(self, request, obj):
        """Runs after the form and its attachments are saved. Returns None if not requested."""
        target = next((t for t in BUTTONS if f"_status_{t.value}" in request.POST), None)
        if target is None:
            return None
        try:
            change_status(obj, target, actor=request.user, request=request)
            self.message_user(request, f"“{obj}” is now {target.label.lower()}.")
        except ValidationError as exc:
            self.message_user(
                request,
                f"Your edits are saved, but the status did not change. {' '.join(exc.messages)}",
                messages.ERROR,
            )
        return HttpResponseRedirect(
            reverse("admin:opportunities_opportunity_change", args=[obj.pk])
        )

    def response_add(self, request, obj, post_url_continue=None):
        return self._apply_status_button(request, obj) or super().response_add(
            request, obj, post_url_continue
        )

    def response_change(self, request, obj):
        return self._apply_status_button(request, obj) or super().response_change(request, obj)
