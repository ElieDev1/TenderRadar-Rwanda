"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { apiSend } from "@/lib/api";
import { Button } from "../ui/button";
import { Notice } from "../ui/notice";
import { useApiForm } from "./use-api-form";

/** Needs a click, because mail scanners open links automatically. */
export function VerifyEmailForm() {
  const token = useSearchParams().get("token");
  const router = useRouter();
  const { formRef, onSubmit, pending, error } = useApiForm(async () => {
    await apiSend("POST", "/auth/verify-email", { token });
    router.push("/login?verified=1");
  });

  if (!token || error?.code === "invalid_link") {
    return (
      <Notice tone="danger">
        <p>This link is not valid or has expired.</p>
        <p>
          <Link href="/login" className="font-semibold underline">
            Log in
          </Link>{" "}
          with your email and password to get a new one.
        </p>
      </Notice>
    );
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-5">
      {error && <Notice tone="danger">{error.message}</Notice>}
      <Button type="submit" pending={pending} pendingLabel="Confirming…" className="w-full">
        Confirm email address
      </Button>
    </form>
  );
}
