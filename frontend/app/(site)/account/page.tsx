import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DashboardPage } from "@/components/dashboard/dashboard-page";
import { DeleteAccountForm, NameForm, PasswordForm } from "@/components/forms/account-forms";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage() {
  return (
    <DashboardPage title="Account">
      <AccountSettings />
    </DashboardPage>
  );
}

async function AccountSettings() {
  const user = await requireUser("/account");
  return (
    <div className="divide-y divide-line border-t border-line">
      <Section title="Details">
        <p className="font-semibold">Email address</p>
        <p className="mb-5 break-words">{user.email}</p>
        <NameForm user={user} />
      </Section>
      <Section title="Password">
        <PasswordForm />
      </Section>
      <Section title="Your data">
        <p>
          Download everything we hold about you: your details, saved opportunities, alerts,
          notifications and security log.
        </p>
        <p className="mt-3">
          <a href="/api/v1/me/export" className="font-semibold text-brand underline">
            Download your data
          </a>
        </p>
      </Section>
      {user.role !== "admin" && (
        <Section title="Delete account">
          <DeleteAccountForm />
        </Section>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-12 gap-y-4 py-8 md:grid-cols-[10rem_1fr]">
      <h2 className="text-xl font-bold">{title}</h2>
      <div className="max-w-md">{children}</div>
    </section>
  );
}
