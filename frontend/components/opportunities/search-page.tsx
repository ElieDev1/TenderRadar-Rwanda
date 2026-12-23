import Link from "next/link";
import { Suspense } from "react";
import {
  type Filters,
  getFilterOptions,
  PAGE_SIZE,
  parseFilters,
  type SearchParams,
  searchOpportunities,
} from "@/lib/opportunities";
import { Notice } from "../ui/notice";
import { Skeleton } from "../ui/skeleton";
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
          <p role="status" className="mb-4 font-semibold">
            {page.count === 1 ? "1 opportunity" : `${page.count.toLocaleString("en")} opportunities`}
          </p>
          {page.count > 0 ? (
            <OpportunityList items={page.results} />
          ) : (
            <Empty filters={filters} path={path} />
          )}
          <Pagination path={path} filters={filters} count={page.count} />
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

function Pagination({ path, filters, count }: { path: string; filters: Filters; count: number }) {
  const pages = Math.ceil(count / PAGE_SIZE);
  if (pages <= 1) return null;
  const current = Number(filters.page ?? 1);
  const href = (page: number) =>
    `${path}?${new URLSearchParams({ ...filters, page: String(page) })}`;
  const link = "font-semibold text-brand underline";
  return (
    <nav aria-label="Pages" className="mt-6 flex items-center justify-between">
      {current > 1 ? <Link href={href(current - 1)} className={link}>Previous page</Link> : <span />}
      <p>
        Page {current} of {pages}
      </p>
      {current < pages ? <Link href={href(current + 1)} className={link}>Next page</Link> : <span />}
    </nav>
  );
}
