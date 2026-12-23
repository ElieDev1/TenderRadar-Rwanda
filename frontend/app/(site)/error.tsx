"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage() {
  return (
    <div className="page-width pt-16">
      <h1 className="text-3xl font-bold tracking-tight">This page could not be loaded</h1>
      <p className="mt-3 text-ink-muted">
        The problem is on our side. Try again in a few minutes.
      </p>
      <Button className="mt-6" onClick={() => window.location.reload()}>
        Reload page
      </Button>
    </div>
  );
}
