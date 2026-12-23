"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { apiSend } from "@/lib/api";
import { Button } from "../ui/button";
import { Field } from "../ui/field";
import { Notice } from "../ui/notice";
import { useApiForm } from "./use-api-form";

export function ResetPasswordForm() {
  const params = useSearchParams();
  const uid = params.get("uid");
  const token = params.get("token");
  const router = useRouter();
  const { formRef, onSubmit, pending, error, fields } = useApiForm(async ({ password }) => {
    await apiSend("POST", "/auth/password/reset/confirm", { uid, token, password });
    router.push("/login?reset=1");
  });

  if (!uid || !token || error?.code === "invalid_link") {
    return (
      <Notice tone="danger">
        <p>This link is not valid, has expired or was already used.</p>
        <p>
          <Link href="/forgot-password" className="font-semibold underline">
            Ask for a new link
          </Link>
        </p>
      </Notice>
    );
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-5">
      {error && <Notice tone="danger">{error.message}</Notice>}
      <Field
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        hint="At least 10 characters. Three unrelated words work well."
        required
        minLength={10}
        maxLength={128}
        errors={fields.password}
      />
      <Button type="submit" pending={pending} pendingLabel="Saving…" className="w-full">
        Save new password
      </Button>
    </form>
  );
}
