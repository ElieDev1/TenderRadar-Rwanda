import { daysUntil, describeDaysLeft, formatDeadline } from "@/lib/format";
import type { OpportunitySummary } from "@/lib/types";

const SOON_DAYS = 7;

type Props = Pick<OpportunitySummary, "deadline_at" | "deadline_has_time" | "is_open">;

export function Deadline({ deadline_at, deadline_has_time, is_open }: Props) {
  if (!deadline_at) {
    return <p className="text-ink-muted">{is_open ? "Deadline not stated" : "Closed"}</p>;
  }
  const days = daysUntil(deadline_at);
  return (
    <div>
      {is_open ? (
        <p className={`font-semibold ${days <= SOON_DAYS ? "text-warning" : ""}`}>
          {describeDaysLeft(days)}
        </p>
      ) : (
        <p className="font-semibold text-ink-muted">Closed</p>
      )}
      <time dateTime={deadline_at} className="text-sm text-ink-muted">
        {formatDeadline(deadline_at, deadline_has_time)}
      </time>
    </div>
  );
}
