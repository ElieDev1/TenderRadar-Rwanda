import type { Metadata } from "next";
import { SearchPage } from "@/components/opportunities/search-page";
import { kindPages } from "@/lib/kinds";
import type { SearchParams } from "@/lib/opportunities";

const page = kindPages.scholarship;

export const metadata: Metadata = { title: page.title };

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return <SearchPage {...page} kind="scholarship" searchParams={searchParams} />;
}
