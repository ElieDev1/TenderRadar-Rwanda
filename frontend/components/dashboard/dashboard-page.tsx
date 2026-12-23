import { type ReactNode, Suspense } from "react";
import { Skeleton } from "../ui/skeleton";
import { SectionNav } from "./section-nav";

/** Frame for every logged-in page. The content loads behind a placeholder. */
export function DashboardPage({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  return (
    <div className="page-width grid grid-cols-1 gap-x-12 gap-y-8 pt-8 lg:grid-cols-[11rem_minmax(0,1fr)] lg:pt-12">
      <Suspense fallback={<Skeleton className="h-11 lg:h-72" />}>
        <SectionNav />
      </Suspense>
      <div className="min-w-0">
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        {intro && <p className="mt-2 max-w-prose text-ink-muted">{intro}</p>}
        <div className="mt-8">
          <Suspense fallback={<Skeleton className="h-80 w-full" />}>{children}</Suspense>
        </div>
      </div>
    </div>
  );
}
