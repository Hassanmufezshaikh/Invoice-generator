// Money and date helpers shared by every screen.

export function formatMoney(amount = 0, currency = "USD") {
  const n = Number(amount) || 0;
  try {
    const locale = currency === "EUR" ? "de-DE" : currency === "INR" ? "en-IN" : "en-US";
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currency || "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(n);
  } catch {
    return `${currency || ""} ${n.toFixed(2)}`.trim();
  }
}

// "YYYY-MM-DD" (or that day at UTC midnight) is a calendar date, not a moment:
// parse it as local midnight so it never shifts a day west of UTC. Anything
// else with a time (e.g. a status change) is a real moment.
export function parseDate(value) {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  const s = String(value);
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:T00:00:00(?:\.000)?Z)?$/);
  const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDate(value, opts = { day: "numeric", month: "short", year: "numeric" }) {
  const d = parseDate(value);
  return d ? d.toLocaleDateString("en-GB", opts) : "";
}

export function todayISO() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function addDaysISO(iso, days) {
  const d = parseDate(iso) || new Date();
  d.setDate(d.getDate() + days);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Whole days from today to `value` (negative = in the past).
export function daysFromToday(value) {
  const d = parseDate(value);
  if (!d) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((d.getTime() - today.getTime()) / 86400000);
}

// What a due date means for an invoice, in plain words, with a tone for colour:
// paid | late | soon (within 7 days) | later | draft | none
export function dueInfo(dueDate, status) {
  const s = String(status || "").toLowerCase();
  if (s === "paid") return { tone: "paid", label: "Paid", days: null };
  const days = daysFromToday(dueDate);
  if (days === null) return { tone: s === "draft" ? "draft" : "none", label: s === "draft" ? "Draft" : "No due date", days };
  if (days < 0) return { tone: "late", label: `${-days} day${days === -1 ? "" : "s"} late`, days };
  if (days === 0) return { tone: "soon", label: "Due today", days };
  if (days <= 7) return { tone: "soon", label: `Due in ${days} day${days === 1 ? "" : "s"}`, days };
  return { tone: s === "draft" ? "draft" : "later", label: `Due ${formatDate(dueDate, { day: "numeric", month: "short" })}`, days };
}

export const CURRENCIES = [
  { code: "INR", label: "₹ INR", symbol: "₹" },
  { code: "USD", label: "$ USD", symbol: "$" },
  { code: "EUR", label: "€ EUR", symbol: "€" },
];

export function currencySymbol(code) {
  return CURRENCIES.find((c) => c.code === code)?.symbol || "$";
}

export function isOutstanding(inv) {
  const s = String(inv?.status || "").toLowerCase();
  return s === "unpaid" || s === "overdue";
}
