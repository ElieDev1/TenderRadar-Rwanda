import "server-only";
import { cache } from "react";
import type {
  FilterOptions,
  OpportunityDetail,
  OpportunitySummary,
  Page,
  PublicOrganization,
} from "./types";

const API_ORIGIN = process.env.API_ORIGIN ?? "http://127.0.0.1:8000";

export const PAGE_SIZE = 20;

/** Search parameters the pages accept. Anything else in the URL is ignored. */
export const FILTER_KEYS = [
  "q",
  "kind",
  "category",
  "organization",
  "organization_type",
  "country",
  "scope",
  "open_to",
  "closing_within",
  "published_within",
  "verified",
  "include_closed",
  "ordering",
  "page",
] as const;

export type Filters = Partial<Record<(typeof FILTER_KEYS)[number], string>>;
export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export function parseFilters(raw: Awaited<SearchParams>): Filters {
  const filters: Filters = {};
  for (const key of FILTER_KEYS) {
    const value = raw[key];
    const first = (Array.isArray(value) ? value[0] : value)?.trim();
    if (first) filters[key] = first;
  }
  return filters;
}

async function get(path: string) {
  return fetch(`${API_ORIGIN}/api/v1${path}`, {
    // Lets Django tell page rendering apart from a single busy visitor.
    headers: { "X-Frontend-Key": process.env.FRONTEND_API_KEY ?? "" },
    cache: "no-store",
  });
}

async function json<T>(response: Response): Promise<T> {
  if (!response.ok) throw new Error(`API answered ${response.status} for ${response.url}`);
  return response.json();
}

/** Returns null when a filter value or page number in the URL is not valid. */
export async function searchOpportunities(filters: Filters & { page_size?: string }) {
  const response = await get(`/opportunities?${new URLSearchParams(filters)}`);
  if (response.status === 400 || response.status === 404) return null;
  return json<Page<OpportunitySummary>>(response);
}

export const getOpportunity = cache(async (slug: string): Promise<OpportunityDetail | null> => {
  const response = await get(`/opportunities/${encodeURIComponent(slug)}`);
  return response.status === 404 ? null : json(response);
});

export const getFilterOptions = cache(async () => json<FilterOptions>(await get("/opportunity-filters")));

/** Returns null when the page number does not exist. */
export async function searchOrganizations(q: string, page: number) {
  const response = await get(`/organizations?${new URLSearchParams({ q, page: String(page) })}`);
  return response.status === 404 ? null : json<Page<PublicOrganization>>(response);
}

export const getOrganization = cache(async (slug: string): Promise<PublicOrganization | null> => {
  const response = await get(`/organizations/${encodeURIComponent(slug)}`);
  return response.status === 404 ? null : json(response);
});
