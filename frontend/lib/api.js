// The one place the frontend names the backend's address.
// The backend still hard-codes http://localhost:4000 in its controllers
// (upload URLs) and the CORS origin http://localhost:5173 in server.js.
export const API_BASE = "http://localhost:4000";

export { apiFetch } from "./apiFetch";
