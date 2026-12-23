import type { Metadata } from "next";
import { Suspense } from "react";
import { NameForm, PasswordForm } from "@/components/forms/account-forms";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/session";
import type { Role } from "@/lib/types";

export const metadata: Metadata = { title: "Account" };

const roleLabels: Record<Role, string> = {
  user: "Personal or business account",
  organization: "Organization account",
  admin: "Administrator",
};

export default function AccountPage() {
  return (
    <div className="page-width pt-12">
      <h1 className="text-3xl font-bold tracking-tight">Account</h1>
      <Suspense fallback={<Skeleton className="mt-8 h-96 w-full" />}>
        <AccountSettings />
      </Suspense>
    </div>
  );
}

async function AccountSettings() {
  const user = await requireUser("/account");
  return (
    <div className="mt-8 divide-y divide-line border-t border-line">
      <Section title="Details">
        <dl className="mb-6 space-y-3">
          <div>
            <dt className="font-semibold">Email address</dt>
            <dd className="break-words">{user.email}</dd>
          </div>
          <div>
            <dt className="font-semibold">Account type</dt>
            <dd>{roleLabels[user.role]}</dd>
          </div>
        </dl>
        <NameForm user={user} />
      </Section>
      <Section title="Password">
        <PasswordForm />
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-x-16 gap-y-6 py-10 md:grid-cols-[1fr_2fr]">
      <h2 className="text-xl font-bold">{title}</h2>
      <div className="max-w-md">{children}</div>
    </section>
  );
}
