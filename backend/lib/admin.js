// Admins are the accounts listed in ADMIN_EMAILS (comma-separated). There is
// no way to become an admin from inside the app.
const ADMIN_EMAILS = new Set(
  String(process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
);

export function isAdminEmail(email) {
  return ADMIN_EMAILS.has(String(email || "").toLowerCase());
}
