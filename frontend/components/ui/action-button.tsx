"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError, apiSend } from "@/lib/api";
import { Button } from "./button";

type Props = {
  method: "POST" | "PATCH" | "PUT" | "DELETE";
  path: string;
  body?: unknown;
  children: React.ReactNode;
  pendingLabel?: string;
  /** Asks this question first. Use for anything that cannot be undone. */
  confirm?: string;
  /** Where to go afterwards. Without it, the current page refreshes. */
  redirectTo?: string;
  look?: "primary" | "secondary" | "link";
};

/** A button that sends one API request and shows the result. */
export function ActionButton({
  method,
  path,
  body,
  children,
  pendingLabel = "Please wait…",
  confirm,
  redirectTo,
  look = "secondary",
}: Props) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function run() {
    if (confirm && !window.confirm(confirm)) return;
    setPending(true);
    setError("");
    try {
      await apiSend(method, path, body);
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Something went wrong. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-start">
      {look === "link" ? (
        <button
          type="button"
          onClick={run}
          disabled={pending}
          className="min-h-11 font-semibold text-brand underline disabled:opacity-60"
        >
          {pending ? pendingLabel : children}
        </button>
      ) : (
        <Button variant={look} onClick={run} pending={pending} pendingLabel={pendingLabel}>
          {children}
        </Button>
      )}
      <span role="alert" className="text-sm font-semibold text-danger">
        {error}
      </span>
    </span>
  );
}
