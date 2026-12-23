import type { Metadata } from "next";
import { DashboardPage } from "@/components/dashboard/dashboard-page";
import { InterestsForm, NotificationForm } from "@/components/dashboard/preference-forms";
import { getFilterOptions } from "@/lib/opportunities";
import { getAsUser, requireUser } from "@/lib/session";
import type { Preferences } from "@/lib/types";

export const metadata: Metadata = { title: "Preferences" };

export default function Page() {
  return (
    <DashboardPage title="Preferences">
      <Forms />
    </DashboardPage>
  );
}

async function Forms() {
  await requireUser("/dashboard/preferences");
  const [preferences, options] = await Promise.all([
    getAsUser<Preferences>("/me/preferences"),
    getFilterOptions(),
  ]);
  return (
    <div className="space-y-12">
      <section>
        <h2 className="text-xl font-bold">Interests</h2>
        <p className="mt-1 mb-5 text-ink-muted">Used for the recommendations on your dashboard.</p>
        <InterestsForm preferences={preferences} options={options} />
      </section>
      <section>
        <h2 className="text-xl font-bold">Notifications</h2>
        <p className="mt-1 mb-5 text-ink-muted">
          We always email you about security, such as a changed password.
        </p>
        <NotificationForm preferences={preferences} />
      </section>
    </div>
  );
}
