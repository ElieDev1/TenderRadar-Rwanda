import type { Metadata } from "next";
import Link from "next/link";
import { DashboardPage } from "@/components/dashboard/dashboard-page";
import { ActionButton } from "@/components/ui/action-button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLinks, pageNumber } from "@/components/ui/page-links";
import { formatDate } from "@/lib/format";
import type { SearchParams } from "@/lib/opportunities";
import { getAsUser, requireUser } from "@/lib/session";
import type { AppNotification, Page as ApiPage } from "@/lib/types";

export const metadata: Metadata = { title: "Notifications" };

const link = "font-semibold text-brand underline";

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return (
    <DashboardPage title="Notifications">
      <Inbox searchParams={searchParams} />
    </DashboardPage>
  );
}

async function Inbox({ searchParams }: { searchParams: SearchParams }) {
  await requireUser("/dashboard/notifications");
  const current = pageNumber((await searchParams).page);
  const page = await getAsUser<ApiPage<AppNotification>>(`/me/notifications?page=${current}`);
  if (page.count === 0) {
    return (
      <EmptyState title="No notifications yet">
        Deadline reminders and new matches appear here.{" "}
        <Link href="/dashboard/preferences" className={link}>
          Choose what you receive
        </Link>
      </EmptyState>
    );
  }
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-x-6">
        <ActionButton method="POST" path="/me/notifications/read" look="link">
          Mark all as read
        </ActionButton>
        <Link href="/dashboard/preferences" className={link}>
          Notification settings
        </Link>
      </div>
      <ul className="border-t border-line">
        {page.results.map((item) => (
          <li key={item.id} className="border-b border-line py-4">
            {!item.is_read && <p className="text-sm font-bold text-brand">New</p>}
            <h2 className={`break-words ${item.is_read ? "" : "font-semibold"}`}>
              <Link href={item.path} className="text-brand underline">
                {item.title}
              </Link>
            </h2>
            {item.body && <p className="mt-1 break-words whitespace-pre-line">{item.body}</p>}
            <p className="mt-1 text-sm text-ink-muted">{formatDate(item.created_at)}</p>
          </li>
        ))}
      </ul>
      <PageLinks path="/dashboard/notifications" current={current} count={page.count} />
    </>
  );
}
