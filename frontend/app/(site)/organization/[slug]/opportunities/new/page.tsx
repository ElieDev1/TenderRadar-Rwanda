import type { Metadata } from "next";
import { DashboardPage } from "@/components/dashboard/dashboard-page";
import { SubmissionForm } from "@/components/organization/submission-form";
import { countryOptions } from "@/lib/countries";
import { getFilterOptions } from "@/lib/opportunities";
import { getAsUser, requireUser } from "@/lib/session";
import type { Membership } from "@/lib/types";

export const metadata: Metadata = { title: "New opportunity" };

type Props = { params: Promise<{ slug: string }> };

export default function Page({ params }: Props) {
  return (
    <DashboardPage
      title="New opportunity"
      intro="Save a draft first. You can then add documents and send it for review."
    >
      <NewSubmission params={params} />
    </DashboardPage>
  );
}

async function NewSubmission({ params }: Props) {
  const { slug } = await params;
  await requireUser(`/organization/${slug}/opportunities/new`);
  const [{ organization }, options] = await Promise.all([
    getAsUser<Membership>(`/me/organizations/${slug}`),
    getFilterOptions(),
  ]);
  return (
    <SubmissionForm
      organization={slug}
      country={organization.country}
      countries={countryOptions}
      options={options}
    />
  );
}
