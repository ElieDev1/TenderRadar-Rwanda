import { Download, ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Deadline } from "@/components/opportunities/deadline";
import { SavePanel } from "@/components/opportunities/save-panel";
import { VerifiedMark } from "@/components/opportunities/verified-mark";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCountry, formatDate, formatFileSize, formatValue } from "@/lib/format";
import { kindLabel, kindPath } from "@/lib/kinds";
import { getFilterOptions, getOpportunity } from "@/lib/opportunities";
import type { Option } from "@/lib/types";

// The whole page depends on one record, so there is nothing useful to show before it loads.
export const instant = false;

type Props = { params: Promise<{ slug: string }> };

const NOT_STATED = "Not stated in the notice";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const item = await getOpportunity((await params).slug);
  return item ? { title: item.title, description: item.description.slice(0, 160) } : {};
}

export default async function OpportunityPage({ params }: Props) {
  const item = await getOpportunity((await params).slug);
  if (!item) notFound();
  const options = await getFilterOptions();
  const label = (list: Option[], value: string) =>
    list.find((option) => option.value === value)?.label ?? value;

  const facts: [string, React.ReactNode][] = [
    ["Value", formatValue(item.value_min, item.value_max, item.currency)],
    ["Who can apply", item.open_to.map((value) => label(options.applicants, value)).join(", ")],
    ["Location", [item.location, formatCountry(item.country)].filter(Boolean).join(", ")],
    ["Issued", item.issued_on && formatDate(item.issued_on)],
    ["Added to TenderRadar", formatDate(item.published_at)],
  ];
  // We assign these ourselves, so their absence says nothing about the notice.
  if (item.category) facts.push(["Field", item.category.name]);
  if (item.scope) facts.push(["Scope", label(options.scopes, item.scope)]);

  return (
    <article className="page-width pt-10">
      <p className="text-sm">
        <Link href={kindPath(item.kind)} className="font-semibold text-brand underline">
          {kindLabel(item.kind)}
        </Link>
      </p>
      <h1 className="mt-2 max-w-4xl text-3xl font-bold tracking-tight break-words">{item.title}</h1>
      <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
        <Link
          href={`/organizations/${item.organization.slug}`}
          className="text-lg text-brand underline"
        >
          {item.organization.name}
        </Link>
        <span className="text-ink-muted">
          {label(options.organization_types, item.organization.organization_type)}
        </span>
        {item.organization.is_verified && <VerifiedMark label="Verified organization" />}
      </p>

      {!item.is_open && (
        <div className="mt-6 max-w-3xl">
          <Notice>This opportunity is closed. It is kept here for reference.</Notice>
        </div>
      )}

      <div className="mt-8 grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_20rem]">
        <aside className="lg:order-last">
          <div className="border-t-4 border-brand bg-surface-sunken p-5">
            <h2 className="text-sm font-semibold">Deadline</h2>
            <Deadline {...item} />
            {/^https?:\/\//.test(item.source_url) && (
              <a
                href={item.source_url}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="mt-5 flex min-h-11 items-center justify-center gap-2 rounded-control bg-brand px-4 py-2 font-semibold text-white hover:bg-brand-strong"
              >
                Open original notice
                <ExternalLink aria-hidden className="size-4" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            )}
            <div className="mt-3">
              <Suspense fallback={<Skeleton className="h-11 w-full" />}>
                <SavePanel slug={item.slug} />
              </Suspense>
            </div>
            <p className="mt-4 text-sm text-ink-muted">
              {item.is_organization_submission && "Submitted by the organization. "}
              {item.is_verified
                ? "We checked this listing against its source."
                : "We have not verified this listing. Check the original before you apply."}
            </p>
          </div>
          <dl className="mt-6 space-y-4">
            {facts.map(([term, value]) => (
              <div key={term}>
                <dt className="text-sm font-semibold">{term}</dt>
                <dd className={value ? "" : "text-ink-muted"}>{value || NOT_STATED}</dd>
              </div>
            ))}
          </dl>
        </aside>

        <div className="max-w-3xl min-w-0 space-y-8">
          <TextSection title="Description" text={item.description} />
          <TextSection title="Eligibility" text={item.eligibility} />
          <TextSection title="Requirements" text={item.requirements} />
          <TextSection title="How to apply" text={item.application_instructions} />
          <TextSection title="Contact" text={item.contact_information} />
          <section>
            <h2 className="text-xl font-bold">Documents</h2>
            {item.attachments.length > 0 ? (
              <ul className="mt-3 divide-y divide-line border-y border-line">
                {item.attachments.map((file) => (
                  <li key={file.id}>
                    <a
                      href={`/api/v1/opportunities/${item.slug}/attachments/${file.id}`}
                      className="flex items-center gap-3 py-3 hover:underline"
                    >
                      <Download aria-hidden className="size-5 shrink-0 text-brand" />
                      <span className="min-w-0 font-semibold break-words text-brand">
                        {file.original_name}
                      </span>
                      <span className="ml-auto shrink-0 text-sm text-ink-muted">
                        {formatFileSize(file.size)}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-ink-muted">
                We have no documents for this listing. The original notice may have some.
              </p>
            )}
          </section>
        </div>
      </div>
    </article>
  );
}

function TextSection({ title, text }: { title: string; text: string }) {
  return (
    <section>
      <h2 className="text-xl font-bold">{title}</h2>
      {text ? (
        <p className="mt-2 break-words whitespace-pre-line">{text}</p>
      ) : (
        <p className="mt-2 text-ink-muted">{NOT_STATED}</p>
      )}
    </section>
  );
}
