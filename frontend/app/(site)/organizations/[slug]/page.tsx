import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OpportunityList } from "@/components/opportunities/opportunity-list";
import { VerifiedMark } from "@/components/opportunities/verified-mark";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLinks, pageNumber } from "@/components/ui/page-links";
import { formatCountry } from "@/lib/format";
import {
  getFilterOptions,
  getOrganization,
  type SearchParams,
  searchOpportunities,
} from "@/lib/opportunities";

// The whole page depends on one record, so there is nothing useful to show before it loads.
export const instant = false;

type Props = { params: Promise<{ slug: string }>; searchParams: SearchParams };

const link = "font-semibold break-words text-brand underline";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const item = await getOrganization((await params).slug);
  return item ? { title: item.name, description: item.description.slice(0, 160) } : {};
}

export default async function OrganizationPage({ params, searchParams }: Props) {
  const item = await getOrganization((await params).slug);
  if (!item) notFound();
  const current = pageNumber((await searchParams).page);
  const [page, options] = await Promise.all([
    searchOpportunities({ organization: item.slug, page: String(current) }),
    getFilterOptions(),
  ]);
  const type = options.organization_types.find((o) => o.value === item.organization_type)?.label;

  return (
    <div className="page-width pt-10">
      <h1 className="max-w-4xl text-3xl font-bold tracking-tight break-words">{item.name}</h1>
      <p className="mt-2 flex flex-wrap gap-x-4 text-ink-muted">
        <span>
          {type}, {formatCountry(item.country)}
        </span>
        {item.is_verified && <VerifiedMark label="Verified organization" />}
      </p>
      {item.description && (
        <p className="mt-6 max-w-prose break-words whitespace-pre-line">{item.description}</p>
      )}
      <ul className="mt-6 flex flex-wrap gap-x-8 gap-y-2">
        {/^https?:\/\//.test(item.website) && (
          <li>
            <a href={item.website} rel="noopener noreferrer nofollow" className={link}>
              {new URL(item.website).hostname}
            </a>
          </li>
        )}
        {item.contact_email && (
          <li>
            <a href={`mailto:${item.contact_email}`} className={link}>
              {item.contact_email}
            </a>
          </li>
        )}
        {item.contact_phone && <li>{item.contact_phone}</li>}
      </ul>

      <section className="mt-10">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <h2 className="text-xl font-bold">Open opportunities</h2>
          <Link href={`/dashboard/alerts/new?organization=${item.slug}`} className={link}>
            Get alerts for this organization
          </Link>
        </div>
        {page && page.count > 0 ? (
          <>
            <OpportunityList items={page.results} headingLevel="h3" />
            <PageLinks path={`/organizations/${item.slug}`} current={current} count={page.count} />
          </>
        ) : (
          <EmptyState title="Nothing is open right now" />
        )}
      </section>
    </div>
  );
}
