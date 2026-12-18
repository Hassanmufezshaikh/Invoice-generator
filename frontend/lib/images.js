import { API_BASE } from "./api";

const BASE = API_BASE.replace(/\/+$/, "");

// Turn whatever the server or a form stored for a logo, stamp or signature
// into a URL the browser can load:
// - data: and blob: URLs stay as they are
// - http(s)://localhost/... and 127.0.0.1 are moved onto API_BASE
// - other absolute URLs stay as they are
// - relative paths ("/uploads/x.png", "uploads/x.png") get API_BASE in front
// Empty values and the string "null" (an old model default) give null.
export function resolveImageUrl(url) {
  if (!url) return null;
  const s = String(url).trim();
  if (!s || s === "null" || s === "undefined") return null;

  if (s.startsWith("data:") || s.startsWith("blob:")) return s;

  if (/^https?:\/\//i.test(s)) {
    try {
      const parsed = new URL(s);
      if (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") {
        return `${BASE}${parsed.pathname}${parsed.search || ""}${parsed.hash || ""}`;
      }
      return parsed.href;
    } catch {
      return null;
    }
  }

  return `${BASE}/${s.replace(/^\/+/, "")}`;
}
