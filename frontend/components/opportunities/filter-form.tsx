import Form from "next/form";
import Link from "next/link";
import { formatCountry } from "@/lib/format";
import type { Filters } from "@/lib/opportunities";
import type { FilterOptions } from "@/lib/types";
import { Button } from "../ui/button";
import { Select } from "../ui/select";

const days = (...values: number[]) =>
  values.map((value) => ({ value: String(value), label: `${value} days` }));

const MORE_KEYS = [
  "country",
  "scope",
  "open_to",
  "closing_within",
  "published_within",
  "verified",
  "include_closed",
] as const;

/** A plain GET form: results can be bookmarked, and it works before JavaScript loads. */
export function FilterForm({
  action,
  filters,
  options,
  showKind,
}: {
  action: string;
  filters: Filters;
  options: FilterOptions;
  showKind: boolean;
}) {
  const active = Object.keys(filters).some((key) => key !== "page" && key !== "ordering");
  return (
    <Form
      key={JSON.stringify(filters)}
      action={action}
      role="search"
      className="space-y-4 rounded-control bg-surface-sunken p-4 sm:p-5"
    >
      {filters.organization && (
        <p>
          <input type="hidden" name="organization" value={filters.organization} />
          Only from{" "}
          <Link
            href={`/organizations/${filters.organization}`}
            className="font-semibold text-brand underline"
          >
            one organization
          </Link>
          . Clear filters to search all.
        </p>
      )}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className={showKind ? "col-span-2 md:col-span-1" : "col-span-2"}>
          <label htmlFor="q" className="block text-sm font-semibold">
            Keyword or organization
          </label>
          <input
            id="q"
            name="q"
            type="search"
            maxLength={200}
            defaultValue={filters.q}
            className="mt-1 min-h-11 w-full rounded-control border border-line-strong bg-surface px-3 py-2"
          />
        </div>
        {showKind && (
          <Select label="Type" name="kind" options={options.kinds} defaultValue={filters.kind} />
        )}
        <Select label="Field" name="category" options={options.categories} defaultValue={filters.category} />
        <Select
          label="Published by"
          name="organization_type"
          options={options.organization_types}
          defaultValue={filters.organization_type}
        />
      </div>

      <details open={MORE_KEYS.some((key) => filters[key])}>
        <summary className="w-fit cursor-pointer font-semibold text-brand">More filters</summary>
        <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-5">
          <Select
            label="Country"
            name="country"
            options={options.countries.map((code) => ({ value: code, label: formatCountry(code) }))}
            defaultValue={filters.country}
          />
          <Select label="Scope" name="scope" options={options.scopes} defaultValue={filters.scope} />
          <Select label="Who can apply" name="open_to" options={options.applicants} defaultValue={filters.open_to} />
          <Select
            label="Closing within"
            name="closing_within"
            options={days(7, 14, 30, 60)}
            defaultValue={filters.closing_within}
          />
          <Select
            label="Added within"
            name="published_within"
            options={days(1, 7, 30)}
            defaultValue={filters.published_within}
          />
        </div>
        <div className="mt-4 flex flex-wrap gap-x-8 gap-y-3">
          <Checkbox name="verified" label="Verified only" checked={filters.verified} />
          <Checkbox name="include_closed" label="Include closed" checked={filters.include_closed} />
        </div>
      </details>

      <div className="flex flex-wrap items-end gap-4">
        <div className="w-44">
          <Select
            label="Sort by"
            name="ordering"
            anyLabel={filters.q ? "Best match" : "Newest"}
            options={[
              ...(filters.q ? [{ value: "newest", label: "Newest" }] : []),
              { value: "deadline", label: "Closing soonest" },
            ]}
            defaultValue={filters.ordering}
          />
        </div>
        <Button type="submit">Search</Button>
        {active && (
          <Link href={action} className="py-2.5 font-semibold text-brand underline">
            Clear filters
          </Link>
        )}
      </div>
    </Form>
  );
}

function Checkbox({ name, label, checked }: { name: string; label: string; checked?: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 py-1">
      <input
        type="checkbox"
        name={name}
        value="true"
        defaultChecked={checked === "true"}
        className="size-5 accent-brand"
      />
      {label}
    </label>
  );
}
