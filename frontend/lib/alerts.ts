import { formatCountry } from "./format";
import { kindLabel } from "./kinds";
import type { AlertFilters, FilterOptions, Option } from "./types";

/** Search filters that make sense for an alert. The API ignores the others too. */
const ALERT_KEYS = [
  "q",
  "kind",
  "category",
  "organization",
  "organization_type",
  "country",
  "scope",
  "open_to",
  "verified",
] as const;

export function pickAlertFilters(raw: Record<string, string | string[] | undefined>) {
  const picked: Record<string, string> = {};
  for (const key of ALERT_KEYS) {
    const value = raw[key];
    const first = Array.isArray(value) ? value[0] : value;
    if (first) picked[key] = first;
  }
  return picked;
}

/** Query string for creating an alert from a search, or "" if there is nothing to follow. */
export function toAlertQuery(filters: Record<string, string | undefined>) {
  return new URLSearchParams(pickAlertFilters(filters)).toString();
}

/** Readable summary, for example: Job, IT, NGO. */
export function describeFilters(filters: AlertFilters, options: FilterOptions) {
  const label = (list: Option[], value: unknown) =>
    list.find((option) => option.value === value)?.label ?? String(value);
  const parts = [
    filters.q && `“${filters.q}”`,
    ...[filters.kind ?? []].flat().map((kind) => kindLabel(String(kind))),
    filters.category && label(options.categories, filters.category),
    filters.organization_type && label(options.organization_types, filters.organization_type),
    filters.organization && `from ${filters.organization}`,
    filters.country && formatCountry(String(filters.country)),
    filters.scope && label(options.scopes, filters.scope),
    filters.open_to && `for ${label(options.applicants, filters.open_to).toLowerCase()}`,
    filters.verified && "verified only",
  ];
  return parts.filter(Boolean).join(", ");
}
