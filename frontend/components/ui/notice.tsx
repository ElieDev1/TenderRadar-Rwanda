import { CircleAlert, CircleCheck, Info } from "lucide-react";
import type { ReactNode } from "react";

const tones = {
  info: { icon: Info, box: "border-line-strong bg-surface-sunken", mark: "text-ink-muted" },
  success: { icon: CircleCheck, box: "border-brand bg-brand-tint", mark: "text-brand" },
  danger: { icon: CircleAlert, box: "border-danger bg-danger-tint", mark: "text-danger" },
};

export function Notice({
  tone = "info",
  children,
}: {
  tone?: keyof typeof tones;
  children: ReactNode;
}) {
  const { icon: Icon, box, mark } = tones[tone];
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={`flex gap-3 rounded-control border p-4 ${box}`}
    >
      <Icon aria-hidden className={`mt-0.5 size-5 shrink-0 ${mark}`} />
      <div className="min-w-0 space-y-2">{children}</div>
    </div>
  );
}
