import "server-only";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import type { User } from "./types";

const API_ORIGIN = process.env.API_ORIGIN ?? "http://127.0.0.1:8000";
const SESSION_COOKIE = "tr_session";

/**
 * The logged-in user, or null. Throws if the API cannot be reached, so callers never
 * mistake an outage for being logged out. Call it inside a <Suspense> boundary.
 */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const response = await fetchAsUser("/auth/me");
  if (!response || response.status === 401) return null;
  if (!response.ok) throw new Error(`Session lookup failed with status ${response.status}`);
  return response.json();
});

async function fetchAsUser(path: string) {
  const session = (await cookies()).get(SESSION_COOKIE);
  if (!session) return null;
  return fetch(`${API_ORIGIN}/api/v1${path}`, {
    headers: { cookie: `${SESSION_COOKIE}=${session.value}` },
    cache: "no-store",
  });
}

/** Read personal data after `requireUser`. Shows the not-found page for a 404. */
export async function getAsUser<T>(path: string): Promise<T> {
  const response = await fetchAsUser(path);
  if (!response || response.status === 401) redirect("/login");
  if (response.status === 404) notFound();
  if (!response.ok) throw new Error(`API answered ${response.status} for ${path}`);
  return response.json();
}

/** For pages that need an account. Django still authorizes every API call itself. */
export async function requireUser(returnTo: string): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  return user;
}
