"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiSend } from "@/lib/api";
import { roleLabels } from "@/lib/submissions";
import type { Option, Organization } from "@/lib/types";
import { useApiForm } from "../forms/use-api-form";
import { Button } from "../ui/button";
import { Field } from "../ui/field";
import { Notice } from "../ui/notice";
import { Select } from "../ui/select";

export function CreateOrganizationForm({
  types,
  countries,
}: {
  types: Option[];
  countries: Option[];
}) {
  const router = useRouter();
  const { formRef, onSubmit, pending, error, fields } = useApiForm(async (values) => {
    const { slug } = await apiSend<Organization>("POST", "/me/organizations", values);
    router.push(`/organization/${slug}`);
    router.refresh();
  });
  return (
    <form ref={formRef} onSubmit={onSubmit} className="max-w-xl space-y-5">
      {error && <Notice tone="danger">{error.message}</Notice>}
      <Field
        label="Official name"
        name="name"
        hint="The name, type and country cannot be changed later."
        required
        maxLength={255}
        errors={fields.name}
      />
      <Select
        label="Type"
        name="organization_type"
        anyLabel="Choose a type"
        required
        options={types}
        errors={fields.organization_type}
      />
      <Select
        label="Country"
        name="country"
        anyLabel={null}
        defaultValue="RW"
        options={countries}
        errors={fields.country}
      />
      <Button type="submit" pending={pending} pendingLabel="Adding…">
        Add organization
      </Button>
    </form>
  );
}

export function ProfileForm({ organization }: { organization: Organization }) {
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const { formRef, onSubmit, pending, error, fields } = useApiForm(async (values) => {
    setSaved(false);
    await apiSend("PATCH", `/me/organizations/${organization.slug}`, values);
    setSaved(true);
    router.refresh();
  });
  return (
    <form ref={formRef} onSubmit={onSubmit} className="max-w-xl space-y-5">
      {error && <Notice tone="danger">{error.message}</Notice>}
      <Field
        label="Description"
        name="description"
        multiline
        defaultValue={organization.description}
        errors={fields.description}
      />
      <Field
        label="Website"
        name="website"
        type="url"
        hint="Starts with https://"
        defaultValue={organization.website}
        errors={fields.website}
      />
      <Field
        label="Public email address"
        name="contact_email"
        type="email"
        defaultValue={organization.contact_email}
        errors={fields.contact_email}
      />
      <Field
        label="Public phone number"
        name="contact_phone"
        type="tel"
        maxLength={40}
        defaultValue={organization.contact_phone}
        errors={fields.contact_phone}
      />
      {saved && <Notice tone="success">The profile is saved.</Notice>}
      <Button type="submit" pending={pending} pendingLabel="Saving…">
        Save profile
      </Button>
    </form>
  );
}

export function InviteForm({ slug }: { slug: string }) {
  const router = useRouter();
  const [invited, setInvited] = useState("");
  const { formRef, onSubmit, pending, error, fields } = useApiForm(async (values, form) => {
    setInvited("");
    await apiSend("POST", `/me/organizations/${slug}/invitations`, values);
    form.reset();
    setInvited(values.email);
    router.refresh();
  });
  return (
    <form ref={formRef} onSubmit={onSubmit} className="max-w-xl space-y-5">
      {error && <Notice tone="danger">{error.message}</Notice>}
      <Field
        label="Email address"
        name="email"
        type="email"
        required
        errors={fields.email}
      />
      <Select
        label="Role"
        name="role"
        anyLabel={null}
        options={[
          { value: "editor", label: `${roleLabels.editor}: manages opportunities` },
          { value: "owner", label: `${roleLabels.owner}: also manages the profile and people` },
        ]}
      />
      {invited && <Notice tone="success">We sent an invitation to {invited}.</Notice>}
      <Button type="submit" variant="secondary" pending={pending} pendingLabel="Sending…">
        Send invitation
      </Button>
    </form>
  );
}
