import { BadgeCheck } from "lucide-react";

export function VerifiedMark({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-1 text-sm font-semibold text-brand">
      <BadgeCheck aria-hidden className="size-4" />
      {label}
    </span>
  );
}
