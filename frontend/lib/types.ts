export type Role = "user" | "organization" | "admin";

export type User = {
  email: string;
  full_name: string;
  role: Role;
  created_at: string;
};

export type Option = { value: string; label: string };

export type FilterOptions = {
  kinds: (Option & { count: number })[];
  categories: Option[];
  organization_types: Option[];
  applicants: Option[];
  scopes: Option[];
  countries: string[];
};

export type OpportunitySummary = {
  slug: string;
  title: string;
  kind: string;
  category: { name: string; slug: string } | null;
  organization: { name: string; slug: string; organization_type: string; is_verified: boolean };
  scope: string;
  country: string;
  location: string;
  deadline_at: string | null;
  deadline_has_time: boolean;
  is_open: boolean;
  is_verified: boolean;
  value_min: string | null;
  value_max: string | null;
  currency: string;
  published_at: string;
};

export type OpportunityDetail = OpportunitySummary & {
  description: string;
  open_to: string[];
  eligibility: string;
  requirements: string;
  application_instructions: string;
  contact_information: string;
  issued_on: string | null;
  source_url: string;
  is_organization_submission: boolean;
  attachments: { id: number; original_name: string; content_type: string; size: number }[];
  updated_at: string;
};

export type Page<T> = { count: number; next: string | null; previous: string | null; results: T[] };
