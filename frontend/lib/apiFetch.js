// fetch() for the backend API. The session JWT lives in an httpOnly cookie
// that page JavaScript can't read, so every call must send cookies
// (credentials: "include"). The X-Requested-With header is the backend's
// CSRF check: state-changing requests without it are rejected with 403.
// Takes the full URL, so callers keep their hard-coded API_BASE.
export function apiFetch(url, options = {}) {
  const headers = new Headers(options.headers || {});
  headers.set("X-Requested-With", "XMLHttpRequest");
  return fetch(url, { ...options, headers, credentials: "include" });
}
