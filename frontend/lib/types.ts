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

export type Dashboard = {
  counts: Record<"saved" | "closing_soon" | "active_alerts" | "unread_notifications", number>;
  has_interests: boolean;
  deadlines: OpportunitySummary[];
  recommended: OpportunitySummary[];
  recently_viewed: OpportunitySummary[];
};

export type AlertFilters = Partial<Record<string, string | string[] | boolean>>;

export type Alert = {
  id: number;
  name: string;
  filters: AlertFilters;
  frequency: "daily" | "weekly";
  is_active: boolean;
};

export type AppNotification = {
  id: number;
  title: string;
  body: string;
  path: string;
  is_read: boolean;
  created_at: string;
};

export type Preferences = {
  kinds: string[];
  categories: string[];
  applicant_type: string;
  country: string;
  notify_deadlines: string;
  notify_matches: string;
  notify_submissions: string;
};

export type Organization = {
  name: string;
  slug: string;
  organization_type: string;
  country: string;
  description: string;
  website: string;
  contact_email: string;
  contact_phone: string;
};

export type PublicOrganization = Organization & { is_verified: boolean; open_count: number };

export type MemberRole = "owner" | "editor";

export type Membership = {
  role: MemberRole;
  organization: Organization & { verification_status: string };
};

export type Invitation = {
  id: number;
  email: string;
  role: MemberRole;
  organization_name: string;
};

export type Member = {
  id: number;
  email: string;
  full_name: string;
  role: MemberRole;
  is_you: boolean;
};

export type SubmissionStatus =
  | "draft"
  | "pending"
  | "published"
  | "rejected"
  | "expired"
  | "archived";

export type SubmissionSummary = {
  slug: string;
  title: string;
  kind: string;
  status: SubmissionStatus;
  deadline_at: string | null;
  deadline_has_time: boolean;
};

export type Submission = SubmissionSummary & {
  review_note: string;
  category: string | null;
  scope: string;
  country: string;
  location: string;
  description: string;
  open_to: string[];
  eligibility: string;
  requirements: string;
  application_instructions: string;
  contact_information: string;
  issued_on: string | null;
  value_min: string | null;
  value_max: string | null;
  currency: string;
  source_url: string;
  attachments: OpportunityDetail["attachments"];
};
