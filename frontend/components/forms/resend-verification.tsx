"use client";

import { useState } from "react";
import { ApiError, apiSend } from "@/lib/api";

export function ResendVerification({ getEmail }: { getEmail: () => string }) {
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function resend() {
    setPending(true);
    try {
      await apiSend("POST", "/auth/verify-email/resend", { email: getEmail() });
      setMessage("We sent another link. Check your inbox and spam folder.");
    } catch (caught) {
      setMessage(caught instanceof ApiError ? caught.message : "The email could not be sent.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={resend}
        disabled={pending}
        className="font-semibold text-brand underline disabled:opacity-60"
      >
        Send the confirmation email again
      </button>
      <p aria-live="polite">{message}</p>
    </div>
  );
}
