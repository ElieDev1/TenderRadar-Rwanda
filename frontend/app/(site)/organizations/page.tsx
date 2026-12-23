import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { VerifiedMark } from "@/components/opportunities/verified-mark";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { PageLinks, pageNumber } from "@/components/ui/page-links";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCountry } from "@/lib/format";
import { getFilterOptions, type SearchParams, searchOrganizations } from "@/lib/opportunities";

export const metadata: Metadata = { title: "Organizations" };

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="page-width pt-10">
      <h1 className="text-3xl font-bold tracking-tight">Organizations</h1>
      <p className="mt-2 max-w-prose text-ink-muted">
        Organizations that publish opportunities on TenderRadar.{" "}
        <Link href="/organization" className="font-semibold text-brand underline">
          Add your organization
        </Link>
      </p>
      <div className="mt-6">
        <Suspense fallback={<Skeleton className="h-80 w-full" />}>
          <Results searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function Results({ searchParams }: { searchParams: SearchParams }) {
  const raw = await searchParams;
  const q = [raw.q ?? ""].flat()[0].trim();
  const current = pageNumber(raw.page);
  const [page, options] = await Promise.all([searchOrganizations(q, current), getFilterOptions()]);
  const typeLabel = (value: string) =>
    options.organization_types.find((option) => option.value === value)?.label ?? value;

  return (
    <>
      <form action="/organizations" className="flex max-w-xl items-end gap-3">
        <div className="min-w-0 grow">
          <Field label="Name" name="q" type="search" defaultValue={q} maxLength={200} key={q} />
        </div>
        <Button type="submit">Search</Button>
      </form>
      <div className="mt-8">
        {!page || page.count === 0 ? (
          <EmptyState title={q ? "No organization matches this name" : "No organizations yet"} />
        ) : (
          <>
            <ul className="border-t border-line">
              {page.results.map((item) => (
                <li key={item.slug} className="border-b border-line py-5">
                  <h2 className="text-lg font-semibold break-words">
                    <Link href={`/organizations/${item.slug}`} className="text-brand underline">
                      {item.name}
                    </Link>
                  </h2>
                  <p className="mt-1 flex flex-wrap gap-x-4 text-ink-muted">
                    <span>
                      {typeLabel(item.organization_type)}, {formatCountry(item.country)}
                    </span>
                    <span>{item.open_count} open</span>
                    {item.is_verified && <VerifiedMark label="Verified" />}
                  </p>
                </li>
              ))}
            </ul>
            <PageLinks
              path="/organizations"
              query={q ? { q } : {}}
              current={current}
              count={page.count}
            />
          </>
        )}
      </div>
    </>
  );
}
