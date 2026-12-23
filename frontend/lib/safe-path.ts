/** Accept only same-site paths, so ?next= cannot send people to another website. */
export function safePath(candidate: string | null, fallback: string) {
  if (!candidate) return fallback;
  try {
    const base = "http://internal.invalid";
    const url = new URL(candidate, base);
    if (!candidate.startsWith("/") || url.origin !== base) return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}
