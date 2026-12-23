import { Suspense } from "react";
import { Logo } from "@/components/logo";
import { Skeleton } from "@/components/ui/skeleton";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex-1 bg-surface-sunken px-5 py-10 sm:py-16">
      <div className="mx-auto max-w-md">
        <header>
          <Logo />
        </header>
        <main id="main" className="mt-8 border-t-4 border-brand bg-surface p-6 sm:p-8">
          <Suspense fallback={<Skeleton className="h-72 w-full" />}>{children}</Suspense>
        </main>
      </div>
    </div>
  );
}
