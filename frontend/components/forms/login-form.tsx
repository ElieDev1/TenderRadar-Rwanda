"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRef } from "react";
import { apiSend } from "@/lib/api";
import { hardNavigate } from "@/lib/hard-navigate";
import { safePath } from "@/lib/safe-path";
import { Button } from "../ui/button";
import { Field } from "../ui/field";
import { Notice } from "../ui/notice";
import { ResendVerification } from "./resend-verification";
import { useApiForm } from "./use-api-form";

export function LoginForm() {
  const params = useSearchParams();
  const email = useRef("");
  const { formRef, onSubmit, pending, error, fields } = useApiForm(async (values) => {
    email.current = values.email;
    await apiSend("POST", "/auth/login", values);
    hardNavigate(safePath(params.get("next"), "/dashboard"));
  });

  return (
    <div className="space-y-6">
      {params.has("verified") && (
        <Notice tone="success">Your email address is confirmed. You can log in now.</Notice>
      )}
      {params.has("reset") && (
        <Notice tone="success">Your password is changed. Log in with the new one.</Notice>
      )}
      {error && (
        <Notice tone="danger">
          <p>{error.message}</p>
          {error.code === "email_not_verified" && <ResendVerification getEmail={() => email.current} />}
        </Notice>
      )}
      <form ref={formRef} onSubmit={onSubmit} className="space-y-5">
        <Field label="Email address" name="email" type="email" autoComplete="email" required errors={fields.email} />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          errors={fields.password}
        />
        <Button type="submit" pending={pending} pendingLabel="Logging in…" className="w-full">
          Log in
        </Button>
      </form>
      <p>
        <Link href="/forgot-password" className="font-semibold text-brand underline">
          Forgotten your password?
        </Link>
      </p>
    </div>
  );
}
