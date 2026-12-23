import type { Metadata } from "next";
import Link from "next/link";
import { DashboardPage } from "@/components/dashboard/dashboard-page";
import { Attachments } from "@/components/organization/attachments";
import { SubmissionForm } from "@/components/organization/submission-form";
import { ActionButton } from "@/components/ui/action-button";
import { Notice } from "@/components/ui/notice";
import { countryOptions } from "@/lib/countries";
import { getFilterOptions } from "@/lib/opportunities";
import { getAsUser, requireUser } from "@/lib/session";
import { statusLabels } from "@/lib/submissions";
import type { Submission, SubmissionStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Manage opportunity" };

// The title is the opportunity's title, so nothing useful can show before it loads.
export const instant = false;

type Props = { params: Promise<{ slug: string; opportunity: string }> };

const link = "font-semibold text-brand underline";

const explanations: Record<SubmissionStatus, string> = {
  draft: "Only your organization can see this. Send it for review when it is ready.",
  pending: "We are checking it. To change something, take it back to draft first.",
  published: "It is online. Published text cannot be edited, because we checked it.",
  rejected: "Change what is needed, then send it again.",
  expired: "The deadline has passed.",
  archived: "It is no longer online.",
};

export default async function Page({ params }: Props) {
  const { slug, opportunity } = await params;
  await requireUser(`/organization/${slug}/opportunities/${opportunity}`);
  const path = `/me/organizations/${slug}/opportunities/${opportunity}`;
  const [item, options] = await Promise.all([getAsUser<Submission>(path), getFilterOptions()]);
  const canEdit = item.status === "draft" || item.status === "rejected";

  return (
    <DashboardPage title={item.title}>
      <div className="space-y-10">
        <p>
          <Link href={`/organization/${slug}`} className={link}>
            Back to the organization
          </Link>
        </p>
        <div className="max-w-2xl space-y-4">
          <Notice tone={item.status === "published" ? "success" : "info"}>
            <p className="font-semibold">{statusLabels[item.status]}</p>
            <p>{explanations[item.status]}</p>
            {item.status === "rejected" && item.review_note && (
              <p className="break-words whitespace-pre-line">Reviewer’s note: {item.review_note}</p>
            )}
          </Notice>
          <div className="flex flex-wrap items-start gap-x-6 gap-y-2">
            {canEdit && (
              <>
                <ActionButton
                  method="POST"
                  path={`${path}/submit`}
                  confirm="Send for review? Save your changes first. You cannot edit while we check it."
                  look="primary"
                >
                  Send for review
                </ActionButton>
                <ActionButton
                  method="DELETE"
                  path={path}
                  confirm="Delete this opportunity and its documents?"
                  redirectTo={`/organization/${slug}`}
                  look="link"
                >
                  Delete
                </ActionButton>
              </>
            )}
            {item.status === "pending" && (
              <ActionButton method="POST" path={`${path}/withdraw`}>
                Take back to draft
              </ActionButton>
            )}
            {item.status === "published" && (
              <>
                <Link href={`/opportunities/${item.slug}`} className={`${link} py-2.5`}>
                  View public page
                </Link>
                <ActionButton
                  method="POST"
                  path={`${path}/take-down`}
                  confirm="Take this opportunity offline? You cannot put it back yourself."
                  look="link"
                >
                  Take offline
                </ActionButton>
              </>
            )}
          </div>
        </div>
        <section>
          <h2 className="mb-4 text-xl font-bold">Documents</h2>
          <Attachments item={item} path={path} canEdit={canEdit} />
        </section>
        {canEdit && (
          <section>
            <h2 className="mb-4 text-xl font-bold">Details</h2>
            <SubmissionForm
              organization={slug}
              country={item.country}
              countries={countryOptions}
              options={options}
              item={item}
            />
          </section>
        )}
      </div>
    </DashboardPage>
  );
}
