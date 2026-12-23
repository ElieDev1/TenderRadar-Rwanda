"use client";

import { type ComponentProps, useId, useState } from "react";

type Props = Omit<ComponentProps<"input">, "id"> & {
  label: string;
  hint?: string;
  errors?: string[];
  multiline?: boolean;
};

/** Labelled input with hint and error text wired up for screen readers. */
export function Field({ label, hint, errors, type = "text", multiline = false, ...props }: Props) {
  const id = useId();
  const [revealed, setRevealed] = useState(false);
  const isPassword = type === "password";
  const hasError = Boolean(errors?.length);
  const describedBy = [hint && `${id}-hint`, hasError && `${id}-error`].filter(Boolean).join(" ");

  const control = {
    ...props,
    id,
    "aria-invalid": hasError || undefined,
    "aria-describedby": describedBy || undefined,
    className: `min-h-11 w-full rounded-control border bg-surface px-3 py-2 ${
      isPassword ? "pr-18" : ""
    } ${hasError ? "border-2 border-danger" : "border-line-strong"}`,
  };

  return (
    <div>
      <label htmlFor={id} className="block font-semibold">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-sm text-ink-muted">
          {hint}
        </p>
      )}
      {hasError && (
        <p id={`${id}-error`} className="mt-1 text-sm font-semibold text-danger">
          {errors!.join(" ")}
        </p>
      )}
      <div className="relative mt-2">
        {multiline ? (
          <textarea {...(control as ComponentProps<"textarea">)} rows={7} />
        ) : (
          <input {...control} type={isPassword && revealed ? "text" : type} />
        )}
        {isPassword && (
          <button
            type="button"
            onClick={() => setRevealed(!revealed)}
            aria-label={revealed ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
            className="absolute inset-y-0 right-0 px-4 text-sm font-semibold text-brand hover:underline"
          >
            {revealed ? "Hide" : "Show"}
          </button>
        )}
      </div>
    </div>
  );
}
