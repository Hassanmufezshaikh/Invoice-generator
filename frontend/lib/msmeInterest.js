// Interest a buyer owes a micro/small/medium supplier for late payment, under
// the MSMED Act 2006: s.15 (when payment is due) and s.16 (the interest).
//
//   - Pay by the agreed date, but the agreed period can't exceed 45 days from
//     acceptance. With no agreement, pay within 15 days of acceptance.
//   - After that "appointed day", interest is compound with monthly rests at
//     three times the Bank Rate notified by the RBI.
//
// Pure functions, no React: used by the Get paid panel and list, the demand
// notice, the Samadhaan pack and the public calculator page.

import { parseDate, todayISO } from "@/lib/format";

// RBI Bank Rate. Source: rbi.org.in home page, "Current Rates" → Policy Rates,
// read on 2026-12-18 (Policy Repo 6.00%, MSF 6.25%, Bank Rate 6.25%).
// Update `rate` and `asOf` when the RBI changes it. A single current rate is
// applied to the whole late period; users can override it on every screen.
export const BANK_RATE = { rate: 6.25, asOf: "2026-12-18", source: "rbi.org.in, Current Rates" };

export const MAX_CREDIT_DAYS = 45;
export const DEFAULT_CREDIT_DAYS = 15;

function iso(d) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function addDays(date, days) {
  const d = new Date(date.getTime());
  d.setDate(d.getDate() + days);
  return d;
}

// Same day of the month, `months` later (clamped to the month's last day).
function addMonths(date, months) {
  const d = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(date.getDate(), last));
  return d;
}

const DAY = 86400000;
function daysBetween(a, b) {
  return Math.round((b.getTime() - a.getTime()) / DAY);
}

// The day after which interest runs, as "YYYY-MM-DD".
// acceptanceDate: when the buyer accepted the goods/services (we default to the
// invoice date). dueDate: the agreed due date, if any.
export function appointedDay(acceptanceDate, dueDate) {
  const accepted = parseDate(acceptanceDate);
  if (!accepted) return null;
  const cap = addDays(accepted, MAX_CREDIT_DAYS);
  const due = parseDate(dueDate);
  if (!due) return iso(addDays(accepted, DEFAULT_CREDIT_DAYS));
  return iso(due.getTime() > cap.getTime() ? cap : due);
}

// Interest on `principal` from the appointed day to `asOf` (default today).
// Whole months compound monthly; the remaining days accrue simple interest on
// the compounded balance, pro rata over 365 days.
export function msmeInterest({
  principal,
  acceptanceDate,
  dueDate,
  asOf = todayISO(),
  bankRate = BANK_RATE.rate,
}) {
  const p = Number(principal) || 0;
  const annual = (Number(bankRate) || 0) * 3;
  const start = appointedDay(acceptanceDate, dueDate);
  const result = {
    principal: p,
    bankRate: Number(bankRate) || 0,
    annualRate: annual,
    appointedDay: start,
    months: 0,
    days: 0,
    daysLate: 0,
    interest: 0,
    totalDue: p,
  };
  const from = parseDate(start);
  const to = parseDate(asOf);
  if (!from || !to || p <= 0 || to.getTime() <= from.getTime()) return result;

  let months = 0;
  while (addMonths(from, months + 1).getTime() <= to.getTime()) months += 1;
  const days = daysBetween(addMonths(from, months), to);

  const monthly = annual / 100 / 12;
  const compounded = p * Math.pow(1 + monthly, months);
  const balance = compounded * (1 + (annual / 100) * (days / 365));
  const interest = Math.round((balance - p) * 100) / 100;

  return {
    ...result,
    months,
    days,
    daysLate: daysBetween(from, to),
    interest,
    totalDue: Math.round((p + interest) * 100) / 100,
  };
}

// Can this invoice claim MSMED interest? `profile` is normalizeProfile() output.
export function msmeEligibility(invoice, profile) {
  const status = String(invoice?.status || "").toLowerCase();
  if (status === "paid") return { eligible: false, reason: "This invoice is paid." };
  if (status === "draft") return { eligible: false, reason: "Drafts haven't been sent yet." };
  if ((invoice?.currency || "USD") !== "INR") {
    return { eligible: false, reason: "MSMED Act interest applies to invoices in rupees (INR)." };
  }
  if (!profile?.udyamNumber) {
    return { eligible: false, reason: "Add your Udyam registration number in your business profile to claim MSMED Act interest." };
  }
  return { eligible: true, reason: "" };
}
