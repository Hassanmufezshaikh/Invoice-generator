"use client";

// Recovery-pack access and the waitlist (Phase "plans, limits, waitlist").
// Until payments exist, Free accounts get one recovery pack (interest, final
// notice, demand notice, Samadhaan pack for one invoice); Pro is unlimited.
// The server records which invoices were unlocked; documents render in the
// browser, so this is a demand test, not a hard paywall.

import { useCallback, useEffect, useState } from "react";
import { API_BASE, apiFetch } from "@/lib/api";

async function readJson(res) {
  return res.json().catch(() => null);
}

// { plan, unlocked, freeLeft } for one invoice, without using the free pack.
export async function recoveryStatus(invoiceId) {
  try {
    const res = await apiFetch(`${API_BASE}/api/recovery/status?invoiceId=${encodeURIComponent(invoiceId)}`, {
      headers: { Accept: "application/json" },
    });
    const json = await readJson(res);
    return res.ok && json?.success ? json.data : null;
  } catch {
    return null;
  }
}

// Unlocks the recovery pack for an invoice (uses the free one if needed).
// Returns { ok: true, data } or { ok: false, needsUpgrade, message }.
export async function startRecovery(invoiceId) {
  try {
    const res = await apiFetch(`${API_BASE}/api/recovery/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ invoiceId }),
    });
    const json = await readJson(res);
    if (res.ok && json?.success) return { ok: true, data: json.data };
    return { ok: false, needsUpgrade: res.status === 402, message: json?.message || "" };
  } catch {
    return { ok: false, needsUpgrade: false, message: "" };
  }
}

// Public: anyone can join, signed in or not.
export async function joinWaitlist({ email, feature, source }) {
  try {
    const res = await apiFetch(`${API_BASE}/api/waitlist`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ email, feature, source }),
    });
    const json = await readJson(res);
    return { ok: res.ok && Boolean(json?.success), message: json?.message || "" };
  } catch {
    return { ok: false, message: "" };
  }
}

// Access to the recovery pack for one invoice.
// status: "loading" | "unlocked" | "available" (free pack unused) | "locked"
export function useRecoveryAccess(invoiceId) {
  const [state, setState] = useState({ status: "loading", plan: "free", freeLeft: 0 });

  useEffect(() => {
    if (!invoiceId) return undefined;
    let cancelled = false;
    recoveryStatus(invoiceId).then((d) => {
      if (cancelled) return;
      if (!d) setState({ status: "locked", plan: "free", freeLeft: 0 });
      else setState({ status: d.unlocked ? "unlocked" : d.freeLeft > 0 ? "available" : "locked", plan: d.plan, freeLeft: d.freeLeft });
    });
    return () => {
      cancelled = true;
    };
  }, [invoiceId]);

  const unlock = useCallback(async () => {
    const r = await startRecovery(invoiceId);
    if (r.ok) setState({ status: "unlocked", plan: r.data.plan, freeLeft: r.data.freeLeft });
    else if (r.needsUpgrade) setState((s) => ({ ...s, status: "locked", freeLeft: 0 }));
    return r;
  }, [invoiceId]);

  return { ...state, unlock };
}
