import type { Metadata } from "next";
import { AlertForm } from "@/components/dashboard/alert-form";
import { DashboardPage } from "@/components/dashboard/dashboard-page";
import { describeFilters, pickAlertFilters } from "@/lib/alerts";
import { formatCountry } from "@/lib/format";
import { getFilterOptions, type SearchParams } from "@/lib/opportunities";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "New alert" };

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return (
    <DashboardPage title="New alert">
      <NewAlert searchParams={searchParams} />
    </DashboardPage>
  );
}

async function NewAlert({ searchParams }: { searchParams: SearchParams }) {
  const filters = pickAlertFilters(await searchParams);
  const query = new URLSearchParams(filters).toString();
  await requireUser(`/dashboard/alerts/new${query && `?${query}`}`);
  const options = await getFilterOptions();
  return (
    <AlertForm
      filters={filters}
      options={options}
      countries={options.countries.map((code) => ({ value: code, label: formatCountry(code) }))}
      suggestedName={describeFilters(filters, options).slice(0, 100)}
    />
  );
}
