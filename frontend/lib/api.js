// The one place the API origin lives. Override it at build time with
// NEXT_PUBLIC_API_BASE (next.config.js reads the same variable for the CSP).
export const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:4000";
export { apiFetch } from "./apiFetch";
