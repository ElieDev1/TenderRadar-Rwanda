import type { Metadata } from "next";
import { SearchPage } from "@/components/opportunities/search-page";
import type { SearchParams } from "@/lib/opportunities";

export const metadata: Metadata = { title: "All opportunities" };

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return <SearchPage title="All opportunities" path="/opportunities" searchParams={searchParams} />;
}
