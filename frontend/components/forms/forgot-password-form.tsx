"use client";

import { useState } from "react";
import { apiSend } from "@/lib/api";
import { Button } from "../ui/button";
import { Field } from "../ui/field";
import { Notice } from "../ui/notice";
import { useApiForm } from "./use-api-form";

export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const { formRef, onSubmit, pending, error, fields } = useApiForm(async (values) => {
    await apiSend("POST", "/auth/password/reset", values);
    setSentTo(values.email);
  });

  if (sentTo) {
    return (
      <Notice tone="success">
        <p className="font-semibold">Check your email</p>
        <p className="break-words">
          If {sentTo} has an account, we sent it a link to choose a new password. The link works for
          1 hour.
        </p>
      </Notice>
    );
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-5">
      {error && <Notice tone="danger">{error.message}</Notice>}
      <Field label="Email address" name="email" type="email" autoComplete="email" required errors={fields.email} />
      <Button type="submit" pending={pending} pendingLabel="Sending…" className="w-full">
        Send reset link
      </Button>
    </form>
  );
}
