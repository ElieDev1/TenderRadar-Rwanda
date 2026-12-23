import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { DashboardPage } from "@/components/dashboard/dashboard-page";
import { OpportunityList } from "@/components/opportunities/opportunity-list";
import { EmptyState } from "@/components/ui/empty-state";
import { getAsUser, requireUser } from "@/lib/session";
import type { Dashboard } from "@/lib/types";

export const metadata: Metadata = { title: "Dashboard" };

const link = "font-semibold text-brand underline";

export default function Page() {
  return (
    <DashboardPage title="Dashboard">
      <Overview />
    </DashboardPage>
  );
}

async function Overview() {
  await requireUser("/dashboard");
  const data = await getAsUser<Dashboard>("/me/dashboard");
  const counts = [
    ["Saved", data.counts.saved, "/dashboard/saved"],
    ["Closing within 30 days", data.counts.closing_soon, "/dashboard/saved"],
    ["Active alerts", data.counts.active_alerts, "/dashboard/alerts"],
    ["Unread notifications", data.counts.unread_notifications, "/dashboard/notifications"],
  ] as const;

  return (
    <div className="space-y-12">
      <ul className="grid grid-cols-2 border-t border-l border-line sm:grid-cols-4">
        {counts.map(([label, value, href]) => (
          <li key={label} className="border-r border-b border-line">
            <Link href={href} className="block h-full p-4 hover:bg-surface-sunken">
              <span className="block text-3xl font-bold">{value}</span>
              <span className="text-sm text-ink-muted">{label}</span>
            </Link>
          </li>
        ))}
      </ul>

      <Section title="Upcoming deadlines">
        {data.deadlines.length > 0 ? (
          <OpportunityList items={data.deadlines} headingLevel="h3" />
        ) : (
          <EmptyState title="Nothing you saved closes in the next 30 days">
            Save an opportunity and we remind you 7 days and 1 day before it closes.{" "}
            <Link href="/opportunities" className={link}>
              Find opportunities
            </Link>
          </EmptyState>
        )}
      </Section>

      <Section title="Recommended for you">
        {data.recommended.length > 0 ? (
          <OpportunityList items={data.recommended} headingLevel="h3" />
        ) : data.has_interests ? (
          <EmptyState title="Nothing open matches your interests right now">
            <Link href="/dashboard/preferences" className={link}>
              Change your interests
            </Link>
          </EmptyState>
        ) : (
          <EmptyState title="Tell us what you are looking for">
            <Link href="/dashboard/preferences" className={link}>
              Choose your interests
            </Link>{" "}
            to see matching opportunities here.
          </EmptyState>
        )}
      </Section>

      {data.recently_viewed.length > 0 && (
        <Section title="Recently viewed">
          <OpportunityList items={data.recently_viewed} headingLevel="h3" />
        </Section>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-4 text-xl font-bold">{title}</h2>
      {children}
    </section>
  );
}
