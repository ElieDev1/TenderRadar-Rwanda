"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { ApiError } from "@/lib/api";

/**
 * Runs `submit` with the form's values and tracks pending and error state.
 * After a failed submission, focus moves to the first field with an error.
 */
export function useApiForm(
  submit: (values: Record<string, string>, form: HTMLFormElement) => Promise<void>,
) {
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  useEffect(() => {
    if (error) formRef.current?.querySelector<HTMLElement>("[aria-invalid]")?.focus();
  }, [error]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form)) as Record<string, string>;
    setPending(true);
    setError(null);
    try {
      await submit(values, form);
    } catch (caught) {
      if (!(caught instanceof ApiError)) throw caught;
      setError(caught);
    } finally {
      setPending(false);
    }
  }

  return { formRef, onSubmit, pending, error, fields: error?.fields ?? {} };
}
