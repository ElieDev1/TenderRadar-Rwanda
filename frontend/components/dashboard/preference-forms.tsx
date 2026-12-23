"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiSend } from "@/lib/api";
import type { FilterOptions, Preferences } from "@/lib/types";
import { useApiForm } from "../forms/use-api-form";
import { Button } from "../ui/button";
import { CheckboxGroup } from "../ui/checkbox-group";
import { Notice } from "../ui/notice";
import { Select } from "../ui/select";

function useSave(toBody: (form: FormData) => Partial<Preferences>) {
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const form = useApiForm(async (_values, element) => {
    setSaved(false);
    await apiSend("PATCH", "/me/preferences", toBody(new FormData(element)));
    setSaved(true);
    router.refresh();
  });
  return { ...form, saved };
}

export function InterestsForm({
  preferences,
  options,
}: {
  preferences: Preferences;
  options: FilterOptions;
}) {
  const { formRef, onSubmit, pending, error, saved } = useSave((form) => ({
    kinds: form.getAll("kinds") as string[],
    categories: form.getAll("categories") as string[],
    applicant_type: form.get("applicant_type") as string,
  }));
  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-6">
      {error && <Notice tone="danger">{error.message}</Notice>}
      <CheckboxGroup legend="Types" name="kinds" options={options.kinds} selected={preferences.kinds} />
      <CheckboxGroup
        legend="Fields"
        name="categories"
        options={options.categories}
        selected={preferences.categories}
      />
      <div className="max-w-xs">
        <Select
          label="I apply as"
          name="applicant_type"
          anyLabel="Not specified"
          options={options.applicants}
          defaultValue={preferences.applicant_type}
        />
      </div>
      {saved && <Notice tone="success">Your interests are saved.</Notice>}
      <Button type="submit" pending={pending} pendingLabel="Saving…">
        Save interests
      </Button>
    </form>
  );
}

const delivery = [
  { value: "email", label: "On TenderRadar and by email" },
  { value: "in_app", label: "On TenderRadar only" },
  { value: "none", label: "Off" },
];

export function NotificationForm({ preferences }: { preferences: Preferences }) {
  const { formRef, onSubmit, pending, error, saved } = useSave(
    (form) => Object.fromEntries(form) as Partial<Preferences>,
  );
  const rows = [
    ["notify_deadlines", "Deadline reminders for saved opportunities"],
    ["notify_matches", "New matches for your alerts"],
    ["notify_submissions", "Decisions on your organization’s submissions"],
  ] as const;
  return (
    <form ref={formRef} onSubmit={onSubmit} className="max-w-md space-y-5">
      {error && <Notice tone="danger">{error.message}</Notice>}
      {rows.map(([name, label]) => (
        <Select
          key={name}
          label={label}
          name={name}
          anyLabel={null}
          options={delivery}
          defaultValue={preferences[name]}
        />
      ))}
      {saved && <Notice tone="success">Your notification settings are saved.</Notice>}
      <Button type="submit" pending={pending} pendingLabel="Saving…">
        Save notification settings
      </Button>
    </form>
  );
}
