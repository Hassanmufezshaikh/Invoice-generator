"use client";

import { useCallback, useEffect, useState } from "react";
import { API_BASE, apiFetch } from "@/lib/api";

// Paperwork kit API: kind is "quotes", "rent-receipts", "employees" or
// "salary-slips". Every call resolves to { ok, status, data, message,
// needsUpgrade } and never throws.
async function call(path, options = {}) {
  try {
    const res = await apiFetch(`${API_BASE}/api/paperwork/${path}`, {
      ...options,
      headers: { Accept: "application/json", ...(options.body ? { "Content-Type": "application/json" } : {}) },
    });
    const json = await res.json().catch(() => null);
    return {
      ok: res.ok && Boolean(json?.success),
      status: res.status,
      data: json?.data,
      message: json?.message || "",
      needsUpgrade: Boolean(json?.needsUpgrade),
    };
  } catch {
    return { ok: false, status: 0, data: null, message: "Check your connection and try again.", needsUpgrade: false };
  }
}

export const pw = {
  list: (kind, query = "") => call(`${kind}${query ? `?${query}` : ""}`),
  get: (kind, id) => call(`${kind}/${encodeURIComponent(id)}`),
  save: (kind, id, body) =>
    call(id ? `${kind}/${encodeURIComponent(id)}` : kind, { method: id ? "PUT" : "POST", body: JSON.stringify(body) }),
  remove: (kind, id) => call(`${kind}/${encodeURIComponent(id)}`, { method: "DELETE" }),
  post: (path, body) => call(path, { method: "POST", body: JSON.stringify(body || {}) }),
};

// A list that reloads when `query` changes.
export function usePaperList(kind, query = "") {
  const [state, setState] = useState({ loading: true, items: [], error: "" });
  const load = useCallback(async () => {
    const r = await pw.list(kind, query);
    setState({
      loading: false,
      items: r.ok && Array.isArray(r.data) ? r.data : [],
      error: r.ok ? "" : "We couldn't load this list. Check your connection and try again.",
    });
  }, [kind, query]);
  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => !cancelled && load());
    return () => {
      cancelled = true;
    };
  }, [load]);
  return { ...state, reload: load };
}

// One record; `id` null means "new" (nothing to load).
export function usePaperDoc(kind, id) {
  const [state, setState] = useState({ status: id ? "loading" : "new", doc: null });
  useEffect(() => {
    if (!id) return undefined;
    let cancelled = false;
    pw.get(kind, id).then((r) => {
      if (!cancelled) setState({ status: r.ok ? "ready" : "missing", doc: r.ok ? r.data : null });
    });
    return () => {
      cancelled = true;
    };
  }, [kind, id]);
  return state;
}

// ---------- months ----------

export function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function addMonths(ym, n) {
  const [y, m] = String(ym).split("-").map(Number);
  if (!y || !m) return "";
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function monthLabel(ym) {
  const [y, m] = String(ym).split("-").map(Number);
  if (!y || !m) return "";
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
}

export function daysInMonth(ym) {
  const [y, m] = String(ym).split("-").map(Number);
  return y && m ? new Date(Date.UTC(y, m, 0)).getUTCDate() : 30;
}

// ---------- amount in words (Indian numbering: thousand, lakh, crore) ----------

const ONES = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve",
  "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

function belowHundred(n) {
  return n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : "");
}
function belowThousand(n) {
  const h = Math.floor(n / 100);
  const r = n % 100;
  return [h ? `${ONES[h]} hundred` : "", r ? belowHundred(r) : ""].filter(Boolean).join(" ");
}
function indianWords(n) {
  if (n === 0) return "";
  if (n >= 1e7) return [indianWords(Math.floor(n / 1e7)), "crore", indianWords(n % 1e7)].filter(Boolean).join(" ");
  const lakh = Math.floor(n / 1e5);
  const thousand = Math.floor((n % 1e5) / 1000);
  const rest = n % 1000;
  return [
    lakh ? `${belowHundred(lakh)} lakh` : "",
    thousand ? `${belowHundred(thousand)} thousand` : "",
    rest ? belowThousand(rest) : "",
  ].filter(Boolean).join(" ");
}

// 12500.5 -> "Rupees twelve thousand five hundred and fifty paise only"
export function rupeesInWords(amount) {
  const paiseTotal = Math.round(Math.abs(Number(amount) || 0) * 100);
  const rupees = Math.floor(paiseTotal / 100);
  const paise = paiseTotal % 100;
  const words = [rupees ? indianWords(rupees) : "zero", paise ? `and ${belowHundred(paise)} paise` : ""].filter(Boolean).join(" ");
  return `Rupees ${words} only`;
}
