import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/session";
import { Logo } from "./logo";
import { LogoutButton } from "./logout-button";
import { ButtonLink } from "./ui/button";
import { Skeleton } from "./ui/skeleton";

export function SiteHeader() {
  return (
    <header className="border-b border-line">
      <div className="page-width flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-3">
        <Logo />
        <Suspense fallback={<Skeleton className="h-11 w-48" />}>
          <AccountNav />
        </Suspense>
      </div>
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
