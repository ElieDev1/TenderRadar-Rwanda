"use client";

import { useState } from "react";
import { apiSend } from "@/lib/api";
import { Button } from "../ui/button";
import { Field } from "../ui/field";
import { Notice } from "../ui/notice";
import { ResendVerification } from "./resend-verification";
import { useApiForm } from "./use-api-form";

const roles = [
  { value: "user", label: "Find opportunities", hint: "For individuals and businesses that apply." },
  { value: "organization", label: "Publish opportunities", hint: "For organizations that issue notices." },
];

export function RegisterForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const { formRef, onSubmit, pending, error, fields } = useApiForm(async (values) => {
    await apiSend("POST", "/auth/register", values);
    setSentTo(values.email);
  });

  if (sentTo) {
    return (
      <Notice tone="success">
        <p className="font-semibold">Check your email</p>
        <p className="break-words">
          We sent a message to {sentTo}. Open the link in it to activate your account.
        </p>
        <ResendVerification getEmail={() => sentTo} />
      </Notice>
    );
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-5">
      {error && <Notice tone="danger">{error.message}</Notice>}
      <fieldset>
        <legend className="font-semibold">What will you use TenderRadar for?</legend>
        <div className="mt-2 divide-y divide-line rounded-control border border-line-strong">
          {roles.map((role, index) => (
            <label key={role.value} className="flex cursor-pointer gap-3 p-3">
              <input
                type="radio"
                name="role"
                value={role.value}
                defaultChecked={index === 0}
                className="mt-1 size-4 accent-brand"
              />
              <span>
                <span className="block font-semibold">{role.label}</span>
                <span className="block text-sm text-ink-muted">{role.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="Full name" name="full_name" autoComplete="name" required maxLength={150} errors={fields.full_name} />
      <Field label="Email address" name="email" type="email" autoComplete="email" required errors={fields.email} />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        hint="At least 10 characters. Three unrelated words work well."
        required
        minLength={10}
        maxLength={128}
        errors={fields.password}
      />
      <Button type="submit" pending={pending} pendingLabel="Creating account…" className="w-full">
        Create account
      </Button>
    </form>
  );
}
