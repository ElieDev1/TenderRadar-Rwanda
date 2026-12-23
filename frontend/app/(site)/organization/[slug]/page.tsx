import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { DashboardPage } from "@/components/dashboard/dashboard-page";
import { InviteForm, ProfileForm } from "@/components/organization/profile-forms";
import { ActionButton } from "@/components/ui/action-button";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLinks, pageNumber } from "@/components/ui/page-links";
import { formatDeadline } from "@/lib/format";
import { kindLabel } from "@/lib/kinds";
import type { SearchParams } from "@/lib/opportunities";
import { getAsUser, requireUser } from "@/lib/session";
import { roleLabels, statusLabels } from "@/lib/submissions";
import type {
  Invitation,
  Member,
  Membership,
  Page as ApiPage,
  SubmissionSummary,
} from "@/lib/types";

export const metadata: Metadata = { title: "Manage organization" };

// The title is the organization's name, so nothing useful can show before it loads.
export const instant = false;

type Props = { params: Promise<{ slug: string }>; searchParams: SearchParams };

export default async function Page({ params, searchParams }: Props) {
  const { slug } = await params;
  const path = `/organization/${slug}`;
  await requireUser(path);
  const { role, organization } = await getAsUser<Membership>(`/me/organizations/${slug}`);
  const isOwner = role === "owner";
  const isVerified = organization.verification_status === "verified";

  return (
    <DashboardPage
      title={organization.name}
      intro={
        isVerified
          ? "Verified organization"
          : "Not verified yet. Verified organizations have a mark next to their name."
      }
    >
      <div className="space-y-12">
        <Section title="Opportunities">
          <Submissions slug={slug} searchParams={searchParams} />
        </Section>
        {isOwner && (
          <Section title="Public profile">
            <ProfileForm organization={organization} />
          </Section>
        )}
        <Section title="People">
          <People slug={slug} isOwner={isOwner} />
        </Section>
      </div>
    </DashboardPage>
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

async function Submissions({ slug, searchParams }: { slug: string; searchParams: SearchParams }) {
  const current = pageNumber((await searchParams).page);
  const page = await getAsUser<ApiPage<SubmissionSummary>>(
    `/me/organizations/${slug}/opportunities?page=${current}`,
  );
  return (
    <>
      <ButtonLink href={`/organization/${slug}/opportunities/new`}>New opportunity</ButtonLink>
      <div className="mt-6">
        {page.count === 0 ? (
          <EmptyState title="No opportunities yet">
            Write a draft, add documents, then send it for review.
          </EmptyState>
        ) : (
          <ul className="border-t border-line">
            {page.results.map((item) => (
              <li key={item.slug} className="border-b border-line py-4">
                <p className="text-sm font-semibold">{statusLabels[item.status]}</p>
                <h3 className="text-lg font-semibold break-words">
                  <Link
                    href={`/organization/${slug}/opportunities/${item.slug}`}
                    className="text-brand underline"
                  >
                    {item.title}
                  </Link>
                </h3>
                <p className="text-ink-muted">
                  {kindLabel(item.kind)}
                  {item.deadline_at &&
                    `, closes ${formatDeadline(item.deadline_at, item.deadline_has_time)}`}
                </p>
              </li>
            ))}
          </ul>
        )}
        <PageLinks path={`/organization/${slug}`} current={current} count={page.count} />
      </div>
    </>
  );
}

async function People({ slug, isOwner }: { slug: string; isOwner: boolean }) {
  const { members, invitations = [] } = await getAsUser<{
    members: Member[];
    invitations?: Invitation[];
  }>(`/me/organizations/${slug}/people`);
  const base = `/me/organizations/${slug}`;
  return (
    <>
      <ul className="border-t border-line">
        {members.map((member) => (
          <li key={member.id} className="border-b border-line py-4">
            <p className="font-semibold break-words">
              {member.full_name}
              {member.is_you && " (you)"}
            </p>
            <p className="break-words text-ink-muted">
              {member.email}, {roleLabels[member.role].toLowerCase()}
            </p>
            <div className="flex flex-wrap gap-x-6">
              {isOwner && !member.is_you && (
                <ActionButton
                  method="PATCH"
                  path={`${base}/people/${member.id}`}
                  body={{ role: member.role === "owner" ? "editor" : "owner" }}
                  look="link"
                >
                  {member.role === "owner" ? "Make editor" : "Make owner"}
                </ActionButton>
              )}
              {member.is_you ? (
                <ActionButton
                  method="DELETE"
                  path={`${base}/people/${member.id}`}
                  confirm="Leave this organization? You lose access to its opportunities."
                  redirectTo="/organization"
                  look="link"
                >
                  Leave organization
                </ActionButton>
              ) : (
                isOwner && (
                  <ActionButton
                    method="DELETE"
                    path={`${base}/people/${member.id}`}
                    confirm={`Remove ${member.full_name} from this organization?`}
                    look="link"
                  >
                    Remove
                  </ActionButton>
                )
              )}
            </div>
          </li>
        ))}
        {invitations.map((item) => (
          <li key={`invitation-${item.id}`} className="border-b border-line py-4">
            <p className="font-semibold break-words">{item.email}</p>
            <p className="text-ink-muted">Invited as {roleLabels[item.role].toLowerCase()}</p>
            <ActionButton method="DELETE" path={`${base}/invitations/${item.id}`} look="link">
              Cancel invitation
            </ActionButton>
          </li>
        ))}
      </ul>
      {isOwner && (
        <div className="mt-8">
          <h3 className="mb-4 text-lg font-bold">Invite a colleague</h3>
          <InviteForm slug={slug} />
        </div>
      )}
    </>
  );
}
