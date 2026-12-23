"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { apiSend } from "@/lib/api";
import { Button } from "../ui/button";
import { Notice } from "../ui/notice";
import { useApiForm } from "./use-api-form";

export function UnsubscribeForm() {
  const token = useSearchParams().get("token");
  const [done, setDone] = useState(false);
  const { formRef, onSubmit, pending, error } = useApiForm(async () => {
    await apiSend("POST", "/unsubscribe", { token });
    setDone(true);
  });

  if (done) {
    return (
      <Notice tone="success">
        We will not send you this kind of email again. You still see these notifications when you log
        in.
      </Notice>
    );
  }
  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-5">
      {error && <Notice tone="danger">{error.message}</Notice>}
      <p>You will still see these notifications when you log in to TenderRadar.</p>
      <Button type="submit" pending={pending}>
        Stop these emails
      </Button>
    </form>
  );
}
