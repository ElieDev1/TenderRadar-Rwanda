/**
 * Full page load, for logging in and out. Client-side navigation would keep pages
 * rendered for the previous session in the router cache.
 */
export function hardNavigate(path: string) {
  window.location.assign(path);
}
