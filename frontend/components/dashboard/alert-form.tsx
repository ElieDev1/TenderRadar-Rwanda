"use client";

import { useRouter } from "next/navigation";
import { apiSend } from "@/lib/api";
import type { FilterOptions, Option } from "@/lib/types";
import { useApiForm } from "../forms/use-api-form";
import { Button } from "../ui/button";
import { Field } from "../ui/field";
import { Notice } from "../ui/notice";
import { Select } from "../ui/select";

export function AlertForm({
  filters,
  options,
  countries,
  suggestedName,
}: {
  filters: Record<string, string>;
  options: FilterOptions;
  countries: Option[];
  suggestedName: string;
}) {
  const router = useRouter();
  const { formRef, onSubmit, pending, error, fields } = useApiForm(
    async ({ name, frequency, ...chosen }) => {
      await apiSend("POST", "/me/alerts", {
        name,
        frequency,
        filters: { ...filters, ...chosen },
      });
      router.push("/dashboard/alerts");
      router.refresh();
    },
  );

  return (
    <form ref={formRef} onSubmit={onSubmit} className="max-w-xl space-y-5">
      {error && <Notice tone="danger">{fields.filters?.[0] ?? error.message}</Notice>}
      <Field label="Keyword or organization" name="q" defaultValue={filters.q} maxLength={200} />
      <div className="grid grid-cols-2 gap-4">
        <Select label="Type" name="kind" options={options.kinds} defaultValue={filters.kind} />
        <Select label="Field" name="category" options={options.categories} defaultValue={filters.category} />
        <Select
          label="Published by"
          name="organization_type"
          options={options.organization_types}
          defaultValue={filters.organization_type}
        />
        <Select label="Who can apply" name="open_to" options={options.applicants} defaultValue={filters.open_to} />
        <Select
          label="Country"
          name="country"
          options={countries}
          defaultValue={filters.country}
        />
        <Select label="Scope" name="scope" options={options.scopes} defaultValue={filters.scope} />
      </div>
      <Field
        label="Name of the alert"
        name="name"
        defaultValue={suggestedName}
        required
        maxLength={100}
        errors={fields.name}
      />
      <Select
        label="How often"
        name="frequency"
        anyLabel={null}
        options={[
          { value: "daily", label: "Every day" },
          { value: "weekly", label: "Every Monday" },
        ]}
      />
      <Button type="submit" pending={pending} pendingLabel="Creating…">
        Create alert
      </Button>
    </form>
  );
}
