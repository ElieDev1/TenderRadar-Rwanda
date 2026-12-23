export type Role = "user" | "organization" | "admin";

export type User = {
  email: string;
  full_name: string;
  role: Role;
  created_at: string;
};
