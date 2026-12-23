import type { Metadata } from "next";
import Link from "next/link";
import { DashboardPage } from "@/components/dashboard/dashboard-page";
import { OpportunityList } from "@/components/opportunities/opportunity-list";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLinks, pageNumber } from "@/components/ui/page-links";
import type { SearchParams } from "@/lib/opportunities";
import { getAsUser, requireUser } from "@/lib/session";
import type { OpportunitySummary, Page as ApiPage } from "@/lib/types";

export const metadata: Metadata = { title: "Saved opportunities" };

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return (
    <DashboardPage
      title="Saved opportunities"
      intro="We remind you 7 days and 1 day before each deadline."
    >
      <Saved searchParams={searchParams} />
    </DashboardPage>
  );
}

async function Saved({ searchParams }: { searchParams: SearchParams }) {
  await requireUser("/dashboard/saved");
  const current = pageNumber((await searchParams).page);
  const page = await getAsUser<ApiPage<OpportunitySummary>>(`/me/saved?page=${current}`);
  if (page.count === 0) {
    return (
      <EmptyState title="You have not saved anything yet">
        Open an opportunity and choose “Save and get reminders”.{" "}
        <Link href="/opportunities" className="font-semibold text-brand underline">
          Find opportunities
        </Link>
      </EmptyState>
    );
  }
  return (
    <>
      <OpportunityList items={page.results} />
      <PageLinks path="/dashboard/saved" current={current} count={page.count} />
    </>
  );
}
