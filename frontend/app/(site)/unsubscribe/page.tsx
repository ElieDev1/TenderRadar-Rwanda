import type { Metadata } from "next";
import { Suspense } from "react";
import { UnsubscribeForm } from "@/components/forms/unsubscribe-form";

export const metadata: Metadata = { title: "Stop emails", robots: { index: false } };

export default function Page() {
  return (
    <div className="page-width max-w-xl pt-12">
      <h1 className="mb-6 text-3xl font-bold tracking-tight">Stop these emails</h1>
      <Suspense>
        <UnsubscribeForm />
      </Suspense>
    </div>
  );
}
