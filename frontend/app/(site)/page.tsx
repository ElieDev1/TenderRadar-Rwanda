import Form from "next/form";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { OpportunityList } from "@/components/opportunities/opportunity-list";
import { Button, ButtonLink } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { kindPath } from "@/lib/kinds";
import { type Filters, getFilterOptions, searchOpportunities } from "@/lib/opportunities";

const noticeFields = [
  ["Who issued it", "The organization behind the notice, and whether we have verified it."],
  ["Who can apply", "Eligibility rules, registration requirements and experience."],
  ["What to submit", "Required documents and how to send them."],
  ["When it closes", "The submission deadline in Kigali time."],
  ["Where it came from", "The original notice, so you can check it yourself."],
];

export default function HomePage() {
  return (
    <>
      <section className="bg-brand-strong text-white">
        <div className="page-width py-14 sm:py-20">
          <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl sm:leading-[1.1]">
            Discover opportunities. Understand requirements. Never miss a deadline.
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-brand-tint">
            Tenders, jobs, grants and scholarships in Rwanda, in one place.
          </p>
          <Form action="/opportunities" role="search" className="mt-8 max-w-2xl">
            <label htmlFor="home-q" className="block font-semibold">
              Search by keyword or organization
            </label>
            <div className="mt-2 flex flex-col gap-3 sm:flex-row">
              <input
                id="home-q"
                name="q"
                type="search"
                maxLength={200}
                className="min-h-12 flex-1 rounded-control bg-surface px-4 text-ink focus-visible:outline-white"
              />
              <Button type="submit" variant="secondary" className="min-h-12 border-white">
                Search
              </Button>
            </div>
          </Form>
        </div>
      </section>

      <section className="page-width pt-14">
        <h2 className="text-2xl font-bold tracking-tight">Browse by type</h2>
        <Suspense fallback={<Skeleton className="mt-5 h-48 w-full" />}>
          <Kinds />
        </Suspense>
      </section>

      <Listing
        title="Closing soon"
        filters={{ ordering: "deadline", closing_within: "14" }}
        href="/opportunities?ordering=deadline"
        empty="Nothing closes in the next 14 days."
      />
      <Listing
        title="Latest"
        filters={{ ordering: "newest" }}
        href="/opportunities"
        empty="No opportunities are open yet. They appear here once reviewed and published."
      />

      <section className="page-width grid gap-x-16 gap-y-8 pt-16 lg:grid-cols-[1fr_2fr]">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">What each listing tells you</h2>
          <p className="mt-3 text-ink-muted">
            If the original notice leaves something out, the listing says so. We do not fill gaps
            with guesses.
          </p>
          <ButtonLink href="/register" className="mt-6">
            Create account
          </ButtonLink>
        </div>
        <dl className="divide-y divide-line border-y border-line">
          {noticeFields.map(([term, detail]) => (
            <div key={term} className="grid gap-1 py-4 sm:grid-cols-[12rem_1fr] sm:gap-6">
              <dt className="font-semibold">{term}</dt>
              <dd className="text-ink-muted">{detail}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}

async function Kinds() {
  await connection();
  const options = await getFilterOptions().catch(() => null);
  if (!options) return <LoadFailure />;
  return (
    <ul className="mt-5 grid border-t border-line sm:grid-cols-2 sm:gap-x-16">
      {options.kinds.map((kind) => (
        <li key={kind.value} className="border-b border-line">
          <Link
            href={kindPath(kind.value)}
            className="flex justify-between gap-4 py-3.5 font-semibold hover:text-brand hover:underline"
          >
            {kind.label}
            <span className="font-normal text-ink-muted">{kind.count} open</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Listing(props: { title: string; filters: Filters; href: string; empty: string }) {
  return (
    <section className="page-width pt-14">
      <div className="mb-5 flex items-baseline justify-between gap-4">
        <h2 className="text-2xl font-bold tracking-tight">{props.title}</h2>
        <Link href={props.href} className="font-semibold text-brand underline">
          See all<span className="sr-only">: {props.title.toLowerCase()}</span>
        </Link>
      </div>
      <Suspense fallback={<Skeleton className="h-40 w-full" />}>
        <ListingItems filters={props.filters} empty={props.empty} />
      </Suspense>
    </section>
  );
}

async function ListingItems({ filters, empty }: { filters: Filters; empty: string }) {
  await connection();
  const page = await searchOpportunities({ ...filters, page_size: "5" }).catch(() => null);
  if (!page) return <LoadFailure />;
  if (page.count === 0) {
    return <p className="border-y border-line py-6 text-ink-muted">{empty}</p>;
  }
  return <OpportunityList items={page.results} headingLevel="h3" />;
}

function LoadFailure() {
  return (
    <p className="mt-5 border-y border-line py-6 text-ink-muted">
      This could not be loaded. Try again in a few minutes.
    </p>
  );
}
