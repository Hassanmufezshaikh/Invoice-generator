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

// Public waitlist sign-ups: a handful per hour is plenty for a person.
export const waitlistLimiter = limiter({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  message: "Too many sign-ups from here, please try again later.",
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

// The one browser origin allowed to call the API with credentials. Used by
// CORS in server.js and by the CSRF check below.
export const ALLOWED_ORIGIN = process.env.CORS_ORIGIN || "http://localhost:5173";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

// CSRF protection for cookie sessions. Every state-changing request must
// carry "X-Requested-With: XMLHttpRequest". A plain HTML form or a
// cross-origin "simple" request can't set a custom header, and a cross-origin
// fetch that tries to is stopped by the CORS preflight (only ALLOWED_ORIGIN
// passes). If the browser sends an Origin header, it must be ALLOWED_ORIGIN.
// Together with the SameSite=Strict cookie this blocks cross-site and
// same-site (other localhost port) request forgery.
export function csrfProtection(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  const origin = req.headers.origin;
  if (origin && origin !== ALLOWED_ORIGIN) {
    return res.status(403).json({ success: false, message: "Origin not allowed" });
  }
  if (req.headers["x-requested-with"] !== "XMLHttpRequest") {
    return res
      .status(403)
      .json({ success: false, message: "Missing CSRF header (X-Requested-With)" });
  }
  return next();
}
