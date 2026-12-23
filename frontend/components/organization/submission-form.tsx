"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiSend } from "@/lib/api";
import { kigaliInputs, kigaliToIso } from "@/lib/format";
import type { FilterOptions, Option, Submission } from "@/lib/types";
import { useApiForm } from "../forms/use-api-form";
import { Button } from "../ui/button";
import { CheckboxGroup } from "../ui/checkbox-group";
import { Field } from "../ui/field";
import { Notice } from "../ui/notice";
import { Select } from "../ui/select";

type Props = {
  organization: string;
  country: string;
  options: FilterOptions;
  countries: Option[];
  /** The draft to edit. Without it, the form creates a new one. */
  item?: Submission;
};

function toBody(form: FormData) {
  const { deadline_date, deadline_time, ...values } = Object.fromEntries(form) as Record<
    string,
    string
  >;
  return {
    ...values,
    category: values.category || null,
    issued_on: values.issued_on || null,
    value_min: values.value_min || null,
    value_max: values.value_max || null,
    open_to: form.getAll("open_to"),
    deadline_at: deadline_date ? kigaliToIso(deadline_date, deadline_time) : null,
    deadline_has_time: Boolean(deadline_time),
  };
}

export function SubmissionForm({ organization, country, countries, options, item }: Props) {
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const base = `/organizations/${organization}/opportunities`;
  const { formRef, onSubmit, pending, error, fields } = useApiForm(async (_values, form) => {
    setSaved(false);
    const body = toBody(new FormData(form));
    if (item) {
      await apiSend("PATCH", `/me${base}/${item.slug}`, body);
      setSaved(true);
    } else {
      const created = await apiSend<Submission>("POST", `/me${base}`, body);
      router.push(`/organization/${organization}/opportunities/${created.slug}`);
    }
    router.refresh();
  });
  const deadline = kigaliInputs(item?.deadline_at ?? null);

  return (
    <form ref={formRef} onSubmit={onSubmit} className="max-w-2xl space-y-6">
      <p className="text-ink-muted">
        Leave a field empty if your notice does not say. Visitors then see “Not stated in the
        notice”.
      </p>
      {error && <Notice tone="danger">{error.message}</Notice>}
      <Field
        label="Title"
        name="title"
        required
        maxLength={300}
        defaultValue={item?.title}
        errors={fields.title}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Type"
          name="kind"
          anyLabel="Choose a type"
          required
          options={options.kinds}
          defaultValue={item?.kind}
          errors={fields.kind}
        />
        <Select
          label="Field"
          name="category"
          anyLabel="Not specified"
          options={options.categories}
          defaultValue={item?.category ?? ""}
          errors={fields.category}
        />
        <Select
          label="Country"
          name="country"
          anyLabel={null}
          options={countries}
          defaultValue={item?.country ?? country}
          errors={fields.country}
        />
        <Select
          label="Scope"
          name="scope"
          anyLabel="Not stated"
          options={options.scopes}
          defaultValue={item?.scope}
          errors={fields.scope}
        />
      </div>
      <Field
        label="Location"
        name="location"
        hint="For example, a district or city"
        maxLength={200}
        defaultValue={item?.location}
        errors={fields.location}
      />
      <Field
        label="Description"
        name="description"
        multiline
        required
        defaultValue={item?.description}
        errors={fields.description}
      />
      <CheckboxGroup
        legend="Who can apply"
        name="open_to"
        options={options.applicants}
        selected={item?.open_to ?? []}
      />
      <Field
        label="Eligibility"
        name="eligibility"
        multiline
        defaultValue={item?.eligibility}
        errors={fields.eligibility}
      />
      <Field
        label="Requirements"
        name="requirements"
        multiline
        defaultValue={item?.requirements}
        errors={fields.requirements}
      />
      <Field
        label="How to apply"
        name="application_instructions"
        multiline
        defaultValue={item?.application_instructions}
        errors={fields.application_instructions}
      />
      <Field
        label="Contact"
        name="contact_information"
        multiline
        hint="This is public."
        defaultValue={item?.contact_information}
        errors={fields.contact_information}
      />
      <div className="grid items-end gap-4 sm:grid-cols-2">
        <Field
          label="Deadline"
          name="deadline_date"
          type="date"
          defaultValue={deadline.date}
          errors={fields.deadline_at}
        />
        <Field
          label="Closing time in Kigali"
          name="deadline_time"
          type="time"
          defaultValue={item?.deadline_has_time ? deadline.time : ""}
        />
        <Field
          label="Notice issued on"
          name="issued_on"
          type="date"
          defaultValue={item?.issued_on ?? ""}
          errors={fields.issued_on}
        />
        <Field
          label="Currency"
          name="currency"
          placeholder="RWF"
          maxLength={3}
          defaultValue={item?.currency}
          errors={fields.currency}
        />
        <Field
          label="Lowest value"
          name="value_min"
          type="number"
          min={0}
          step="0.01"
          defaultValue={item?.value_min ?? ""}
          errors={fields.value_min}
        />
        <Field
          label="Highest value"
          name="value_max"
          type="number"
          min={0}
          step="0.01"
          defaultValue={item?.value_max ?? ""}
          errors={fields.value_max}
        />
      </div>
      <Field
        label="Link to the notice on your website"
        name="source_url"
        type="url"
        maxLength={1000}
        defaultValue={item?.source_url}
        errors={fields.source_url}
      />
      {saved && <Notice tone="success">Your changes are saved.</Notice>}
      <Button type="submit" variant={item ? "secondary" : "primary"} pending={pending} pendingLabel="Saving…">
        {item ? "Save changes" : "Save draft"}
      </Button>
    </form>
  );
}
