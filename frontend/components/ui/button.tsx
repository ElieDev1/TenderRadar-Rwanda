import Link from "next/link";
import type { ComponentProps } from "react";

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-control border px-5 py-2 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60";

const variants = {
  primary: "border-brand bg-brand text-white hover:border-brand-strong hover:bg-brand-strong",
  secondary: "border-line-strong bg-surface text-ink hover:bg-surface-sunken",
};

type Variant = keyof typeof variants;

export function Button({
  variant = "primary",
  pending = false,
  pendingLabel = "Please wait…",
  className = "",
  children,
  ...props
}: ComponentProps<"button"> & { variant?: Variant; pending?: boolean; pendingLabel?: string }) {
  return (
    <button
      {...props}
      disabled={pending || props.disabled}
      className={`${base} ${variants[variant]} ${className}`}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}

export function ButtonLink({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link {...props} className={`${base} ${variants[variant]} ${className}`} />;
}
