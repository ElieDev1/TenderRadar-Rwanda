import type { Metadata } from "next";
import Link from "next/link";
import { DashboardPage } from "@/components/dashboard/dashboard-page";
import { ActionButton } from "@/components/ui/action-button";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { describeFilters } from "@/lib/alerts";
import { getFilterOptions } from "@/lib/opportunities";
import { getAsUser, requireUser } from "@/lib/session";
import type { Alert } from "@/lib/types";

export const metadata: Metadata = { title: "Alerts" };

export default function Page() {
  return (
    <DashboardPage
      title="Alerts"
      intro="An alert follows a search and tells you when something new is published."
    >
      <Alerts />
    </DashboardPage>
  );
}

async function Alerts() {
  await requireUser("/dashboard/alerts");
  const [alerts, options] = await Promise.all([
    getAsUser<Alert[]>("/me/alerts"),
    getFilterOptions(),
  ]);
  return (
    <>
      <ButtonLink href="/dashboard/alerts/new">New alert</ButtonLink>
      <div className="mt-6">
        {alerts.length === 0 ? (
          <EmptyState title="You have no alerts">
            You can also{" "}
            <Link href="/opportunities" className="font-semibold text-brand underline">
              search
            </Link>{" "}
            and choose “Get alerts for this search”.
          </EmptyState>
        ) : (
          <ul className="border-t border-line">
            {alerts.map((alert) => (
              <li key={alert.id} className="border-b border-line py-4">
                <h2 className="font-semibold break-words">{alert.name}</h2>
                <p className="text-ink-muted">{describeFilters(alert.filters, options)}</p>
                <p className="text-ink-muted">
                  {alert.is_active
                    ? alert.frequency === "daily"
                      ? "Checked every day"
                      : "Checked every Monday"
                    : "Paused"}
                </p>
                <div className="flex gap-6">
                  <ActionButton
                    method="PATCH"
                    path={`/me/alerts/${alert.id}`}
                    body={{ is_active: !alert.is_active }}
                    look="link"
                  >
                    {alert.is_active ? "Pause" : "Resume"}
                  </ActionButton>
                  <ActionButton
                    method="DELETE"
                    path={`/me/alerts/${alert.id}`}
                    confirm={`Delete the alert “${alert.name}”?`}
                    look="link"
                  >
                    Delete
                  </ActionButton>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
