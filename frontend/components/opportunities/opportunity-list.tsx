import Link from "next/link";
import { formatCountry, formatValue } from "@/lib/format";
import { kindLabel } from "@/lib/kinds";
import type { OpportunitySummary } from "@/lib/types";
import { Deadline } from "./deadline";
import { VerifiedMark } from "./verified-mark";

export function OpportunityList({
  items,
  headingLevel: Heading = "h2",
}: {
  items: OpportunitySummary[];
  headingLevel?: "h2" | "h3";
}) {
  return (
    <ul className="border-t border-line">
      {items.map((item) => (
        <li
          key={item.slug}
          className="grid gap-x-8 gap-y-3 border-b border-line py-5 sm:grid-cols-[1fr_17rem]"
        >
          <div className="min-w-0">
            <p className="text-sm text-ink-muted">
              {[kindLabel(item.kind), item.category?.name].filter(Boolean).join(", ")}
            </p>
            <Heading className="mt-1 text-lg font-semibold break-words">
              <Link
                href={`/opportunities/${item.slug}`}
                className="text-brand underline decoration-line-strong underline-offset-4 hover:decoration-2"
              >
                {item.title}
              </Link>
            </Heading>
            <p className="mt-1 break-words">{item.organization.name}</p>
            <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-muted">
              <span>{[item.location, formatCountry(item.country)].filter(Boolean).join(", ")}</span>
              {formatValue(item.value_min, item.value_max, item.currency) && (
                <span>{formatValue(item.value_min, item.value_max, item.currency)}</span>
              )}
              {item.is_verified && <VerifiedMark label="Verified" />}
            </p>
          </div>
          <Deadline {...item} />
        </li>
      ))}
    </ul>
  );
}
