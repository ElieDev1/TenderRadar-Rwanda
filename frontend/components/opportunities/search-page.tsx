import Link from "next/link";
import { Suspense } from "react";
import {
  type Filters,
  getFilterOptions,
  parseFilters,
  type SearchParams,
  searchOpportunities,
} from "@/lib/opportunities";
import { PageLinks, pageNumber } from "../ui/page-links";
import { Notice } from "../ui/notice";
import { Skeleton } from "../ui/skeleton";
import { toAlertQuery } from "@/lib/alerts";
import { FilterForm } from "./filter-form";
import { OpportunityList } from "./opportunity-list";

type Props = { title: string; path: string; kind?: string; searchParams: SearchParams };

/** Shared by /opportunities and the pages preset to one kind. */
export function SearchPage({ title, ...props }: Props) {
  return (
    <div className="page-width pt-10">
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      <Suspense
        fallback={
          <div className="mt-6 space-y-6">
            <Skeleton className="h-52 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        }
      >
        <Results {...props} />
      </Suspense>
    </div>
  );
}

async function Results({ path, kind, searchParams }: Omit<Props, "title">) {
  const filters = parseFilters(await searchParams);
  if (kind) delete filters.kind;
  const [options, page] = await Promise.all([
    getFilterOptions(),
    searchOpportunities(kind ? { ...filters, kind } : filters),
  ]);

  const alertQuery = toAlertQuery(kind ? { ...filters, kind } : filters);

  return (
    <div className="mt-6">
      <FilterForm action={path} filters={filters} options={options} showKind={!kind} />
      {page === null ? (
        <div className="mt-8">
          <Notice tone="danger">
            <p>This address contains a filter or page number that does not exist.</p>
            <p>
              <Link href={path} className="font-semibold underline">
                Start a new search
              </Link>
            </p>
          </Notice>
        </div>
      ) : (
        <section aria-label="Results" className="mt-8">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
            <p role="status" className="font-semibold">
              {page.count === 1
                ? "1 opportunity"
                : `${page.count.toLocaleString("en")} opportunities`}
            </p>
            {alertQuery && (
              <Link
                href={`/dashboard/alerts/new?${alertQuery}`}
                className="font-semibold text-brand underline"
              >
                Get alerts for this search
              </Link>
            )}
          </div>
          {page.count > 0 ? (
            <OpportunityList items={page.results} />
          ) : (
            <Empty filters={filters} path={path} />
          )}
          <PageLinks
            path={path}
            query={filters}
            current={pageNumber(filters.page)}
            count={page.count}
          />
        </section>
      )}
    </div>
  );
}

function Empty({ filters, path }: { filters: Filters; path: string }) {
  const filtered = Object.keys(filters).length > 0;
  return (
    <div className="border-y border-line py-10">
      <p className="font-semibold">
        {filtered ? "Nothing matches these filters" : "Nothing is open here at the moment"}
      </p>
      <p className="mt-1 text-ink-muted">
        {filtered ? (
          <>
            Try fewer filters, or{" "}
            <Link href={path} className="font-semibold text-brand underline">
              see everything
            </Link>
            .
          </>
        ) : (
          "New opportunities appear here as soon as they are reviewed and published."
        )}
      </p>
    </div>
  );
}
