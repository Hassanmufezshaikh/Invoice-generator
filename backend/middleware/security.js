import { rateLimit } from "express-rate-limit";

// Rate limits. In-memory store: fine for one process; use a shared store
// (e.g. Redis) if the API is ever run as several instances.
function limiter({ windowMs, limit, message }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { success: false, message },
  });
}

// Every /api request: generous, just stops floods.
export const apiLimiter = limiter({
  windowMs: 15 * 60 * 1000,
  limit: 1000,
  message: "Too many requests, please try again later.",
});

// Login / register: slows password guessing and account spam.
export const authLimiter = limiter({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: "Too many sign-in attempts, please try again in 15 minutes.",
});

// AI generation spends Gemini credits.
export const aiLimiter = limiter({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  message: "AI generation limit reached, please try again later.",
});

// Escape user text before putting it in a MongoDB $regex, so a search
// can't inject regex syntax (or a catastrophic-backtracking pattern).
export function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Read a query-string value as a plain string. Express can hand back an
// array (?status=a&status=b); anything that isn't a string is ignored.
export function queryString(value, maxLength = 200) {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, maxLength);
}

// Body fields stored as text must be strings, not objects such as
// {"$gt": ""}. Numbers and booleans are turned into strings; anything else
// becomes the fallback.
export function cleanString(value, fallback = "", maxLength = 2000) {
  if (value === undefined || value === null) return fallback;
  if (typeof value === "number" || typeof value === "boolean") value = String(value);
  if (typeof value !== "string") return fallback;
  return value.trim().slice(0, maxLength);
}

const DATA_IMAGE = /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=\s]+$/i;

// Image fields (logo, stamp, signature) may only hold an http(s) URL or a
// base64 PNG/JPG/WEBP/GIF data URL. Rejects javascript:, data:text/html,
// SVG (which can carry script) and non-string values.
export function safeImageUrl(value) {
  if (value === undefined) return undefined;
  if (value === null || value === "" || value === "null") return null;
  if (typeof value !== "string") return null;
  const v = value.trim();
  if (DATA_IMAGE.test(v)) return v;
  try {
    const url = new URL(v);
    if (url.protocol === "http:" || url.protocol === "https:") return url.toString();
  } catch {
    /* not a URL */
  }
  return null;
}
