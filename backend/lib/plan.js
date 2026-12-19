// Plans and limits for the "Get paid" recovery features.
// There is no checkout yet, so Pro comes from the stored `plan` field or from
// PRO_EMAILS (comma-separated, for testers and early customers).

export const FREE_RECOVERY_PACKS = 1;
// Paperwork kit: saved employees a free account may keep (Pro: no limit).
export const FREE_EMPLOYEES = 2;

const PRO_EMAILS = new Set(
  String(process.env.PRO_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
);

export function effectivePlan(user) {
  if (!user) return "free";
  if (user.plan === "pro") return "pro";
  return PRO_EMAILS.has(String(user.email || "").toLowerCase()) ? "pro" : "free";
}
