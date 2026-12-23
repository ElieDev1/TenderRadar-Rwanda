/** Browser-side API client. Server components use lib/session.ts instead. */

const BASE = "/api/v1";
const CSRF_COOKIE = "tr_csrf";

export type FieldErrors = Record<string, string[]>;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields: FieldErrors = {},
  ) {
    super(message);
  }
}

function readCsrfCookie() {
  return document.cookie
    .split("; ")
    .find((entry) => entry.startsWith(`${CSRF_COOKIE}=`))
    ?.slice(CSRF_COOKIE.length + 1);
}

async function csrfToken() {
  if (!readCsrfCookie()) await fetch(`${BASE}/auth/csrf`);
  return readCsrfCookie() ?? "";
}

export async function apiSend<T = void>(
  method: "POST" | "PATCH" | "PUT" | "DELETE",
  path: string,
  body?: unknown,
): Promise<T> {
  const isUpload = body instanceof FormData;
  let response: Response;
  try {
    response = await fetch(`${BASE}${path}`, {
      method,
      // The browser sets the content type of a file upload itself.
      headers: {
        "X-CSRFToken": await csrfToken(),
        ...(isUpload ? {} : { "Content-Type": "application/json" }),
      },
      body: isUpload ? body : JSON.stringify(body ?? {}),
    });
  } catch {
    throw new ApiError(0, "network", "We could not reach TenderRadar. Check your connection and try again.");
  }

  const text = await response.text();
  if (response.ok) return (text ? JSON.parse(text) : undefined) as T;

  if (response.status === 429) {
    throw new ApiError(429, "throttled", "Too many attempts. Wait a while, then try again.");
  }
  try {
    const { error } = JSON.parse(text);
    if (response.status === 401) {
      throw new ApiError(401, error.code, "You were logged out. Log in again to continue.");
    }
    throw new ApiError(response.status, error.code, error.message, error.fields);
  } catch (caught) {
    if (caught instanceof ApiError) throw caught;
    throw new ApiError(response.status, "server", "Something went wrong on our side. Try again in a few minutes.");
  }
}
