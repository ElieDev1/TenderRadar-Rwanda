"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiSend } from "@/lib/api";
import { hardNavigate } from "@/lib/hard-navigate";
import type { User } from "@/lib/types";
import { Button } from "../ui/button";
import { Field } from "../ui/field";
import { Notice } from "../ui/notice";
import { useApiForm } from "./use-api-form";

export function NameForm({ user }: { user: User }) {
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const { formRef, onSubmit, pending, error, fields } = useApiForm(async (values) => {
    setSaved(false);
    await apiSend<User>("PATCH", "/auth/me", values);
    setSaved(true);
    router.refresh();
  });

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-5">
      {error && <Notice tone="danger">{error.message}</Notice>}
      {saved && <Notice tone="success">Your name is saved.</Notice>}
      <Field
        label="Full name"
        name="full_name"
        autoComplete="name"
        defaultValue={user.full_name}
        required
        maxLength={150}
        errors={fields.full_name}
      />
      <Button type="submit" pending={pending} pendingLabel="Saving…">
        Save name
      </Button>
    </form>
  );
}

export function PasswordForm() {
  const [saved, setSaved] = useState(false);
  const { formRef, onSubmit, pending, error, fields } = useApiForm(async (values, form) => {
    setSaved(false);
    await apiSend("POST", "/auth/password/change", values);
    form.reset();
    setSaved(true);
  });

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-5">
      {error && <Notice tone="danger">{error.message}</Notice>}
      {saved && (
        <Notice tone="success">Your password is changed. Other devices were logged out.</Notice>
      )}
      <Field
        label="Current password"
        name="current_password"
        type="password"
        autoComplete="current-password"
        required
        errors={fields.current_password}
      />
      <Field
        label="New password"
        name="new_password"
        type="password"
        autoComplete="new-password"
        hint="At least 10 characters."
        required
        minLength={10}
        maxLength={128}
        errors={fields.new_password}
      />
      <Button type="submit" pending={pending} pendingLabel="Saving…">
        Change password
      </Button>
    </form>
  );
}

export function DeleteAccountForm() {
  const { formRef, onSubmit, pending, error, fields } = useApiForm(async (values) => {
    if (!window.confirm("Delete your account permanently?")) return;
    await apiSend("POST", "/auth/delete-account", values);
    hardNavigate("/");
  });
  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-5">
      <p>
        This erases your account, saved opportunities, alerts and notifications. It cannot be undone.
        Opportunities published by your organization stay online.
      </p>
      {error && <Notice tone="danger">{error.message}</Notice>}
      <Field
        label="Your password"
        name="current_password"
        type="password"
        autoComplete="current-password"
        required
        errors={fields.current_password}
      />
      <Button type="submit" variant="secondary" pending={pending} pendingLabel="Deleting…">
        Delete account
      </Button>
    </form>
  );
}
