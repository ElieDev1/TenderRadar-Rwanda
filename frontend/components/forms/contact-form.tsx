"use client";

import { useState } from "react";
import { apiSend } from "@/lib/api";
import { Button } from "../ui/button";
import { Field } from "../ui/field";
import { Notice } from "../ui/notice";
import { useApiForm } from "./use-api-form";

export function ContactForm() {
  const [sent, setSent] = useState(false);
  const { formRef, onSubmit, pending, error, fields } = useApiForm(async (values) => {
    await apiSend("POST", "/contact", values);
    setSent(true);
  });

  if (sent) {
    return <Notice tone="success">We received your message. If it needs a reply, we will email you.</Notice>;
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-5">
      {error && <Notice tone="danger">{error.message}</Notice>}
      <Field label="Name" name="name" autoComplete="name" required maxLength={150} errors={fields.name} />
      <Field label="Email address" name="email" type="email" autoComplete="email" required errors={fields.email} />
      <Field label="Message" name="message" multiline required maxLength={5000} errors={fields.message} />
      <Button type="submit" pending={pending} pendingLabel="Sending…">
        Send message
      </Button>
    </form>
  );
}
