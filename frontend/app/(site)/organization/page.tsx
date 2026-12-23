import type { Metadata } from "next";
import Link from "next/link";
import { DashboardPage } from "@/components/dashboard/dashboard-page";
import { CreateOrganizationForm } from "@/components/organization/profile-forms";
import { ActionButton } from "@/components/ui/action-button";
import { countryOptions } from "@/lib/countries";
import { getFilterOptions } from "@/lib/opportunities";
import { getAsUser, requireUser } from "@/lib/session";
import { roleLabels } from "@/lib/submissions";
import type { Invitation, Membership } from "@/lib/types";

export const metadata: Metadata = { title: "Your organizations" };

export default function Page() {
  return (
    <DashboardPage
      title="Your organizations"
      intro="Publish opportunities for an organization you work for. We review each one before it goes online."
    >
      <Organizations />
    </DashboardPage>
  );
}

async function Organizations() {
  await requireUser("/organization");
  const [{ memberships, invitations }, options] = await Promise.all([
    getAsUser<{ memberships: Membership[]; invitations: Invitation[] }>("/me/organizations"),
    getFilterOptions(),
  ]);
  const form = (
    <CreateOrganizationForm types={options.organization_types} countries={countryOptions} />
  );
  return (
    <div className="space-y-12">
      {invitations.length > 0 && (
        <section>
          <h2 className="text-xl font-bold">Invitations</h2>
          <ul className="mt-4 border-t border-line">
            {invitations.map((item) => (
              <li key={item.id} className="border-b border-line py-4">
                <p className="break-words">
                  <strong>{item.organization_name}</strong> invited you as{" "}
                  {roleLabels[item.role].toLowerCase()}.
                </p>
                <div className="mt-3 flex items-start gap-6">
                  <ActionButton method="POST" path={`/me/invitations/${item.id}`} look="primary">
                    Accept
                  </ActionButton>
                  <ActionButton method="DELETE" path={`/me/invitations/${item.id}`} look="link">
                    Decline
                  </ActionButton>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      {memberships.length > 0 && (
        <ul className="border-t border-line">
          {memberships.map(({ role, organization }) => (
            <li key={organization.slug} className="border-b border-line py-4">
              <h2 className="text-lg font-semibold break-words">
                <Link href={`/organization/${organization.slug}`} className="text-brand underline">
                  {organization.name}
                </Link>
              </h2>
              <p className="text-ink-muted">{roleLabels[role]}</p>
            </li>
          ))}
        </ul>
      )}
      {memberships.length > 0 ? (
        <details>
          <summary className="cursor-pointer font-semibold text-brand underline">
            Add another organization
          </summary>
          <div className="mt-6">{form}</div>
        </details>
      ) : (
        <section>
          <h2 className="mb-5 text-xl font-bold">Add an organization</h2>
          {form}
        </section>
      )}
    </div>
  );
}
