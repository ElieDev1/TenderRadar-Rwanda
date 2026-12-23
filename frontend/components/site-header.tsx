import Link from "next/link";
import { Suspense } from "react";
import { kindPages } from "@/lib/kinds";
import { getCurrentUser } from "@/lib/session";
import { Logo } from "./logo";
import { LogoutButton } from "./logout-button";
import { ButtonLink } from "./ui/button";
import { Skeleton } from "./ui/skeleton";

const links = [
  ["/opportunities", "All opportunities"],
  ...Object.values(kindPages).map(({ path, title }) => [path, title]),
];

export function SiteHeader() {
  return (
    <header className="border-b border-line">
      <div className="page-width flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-3">
        <Logo />
        <Suspense fallback={<Skeleton className="h-11 w-48" />}>
          <AccountNav />
        </Suspense>
      </div>
      <nav aria-label="Main" className="border-t border-line">
        <ul className="page-width flex gap-x-6 overflow-x-auto">
          {links.map(([href, label]) => (
            <li key={href} className="shrink-0">
              <Link href={href} className="block py-3 font-semibold hover:text-brand hover:underline">
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}

async function AccountNav() {
  // Public pages must keep working when the API is down.
  const user = await getCurrentUser().catch(() => null);
  return (
    <nav aria-label="Account" className="flex items-center gap-5">
      {user ? (
        <>
          <Link href="/account" className="font-semibold hover:underline">
            Account
          </Link>
          <LogoutButton />
        </>
      ) : (
        <>
          <Link href="/login" className="font-semibold hover:underline">
            Log in
          </Link>
          <ButtonLink href="/register">Create account</ButtonLink>
        </>
      )}
    </nav>
  );
}
