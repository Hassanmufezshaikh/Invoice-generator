"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { API_BASE, apiFetch } from "@/lib/api";
import { daysFromToday, formatMoney, isOutstanding } from "@/lib/format";
import { normalizeClient, useBusinessProfile } from "@/lib/invoice";
import { baseDueDate, reminderPlan } from "@/lib/reminders";
import { invoiceKey, invoicePath } from "@/lib/useInvoiceActions";
import { invoiceInterest } from "@/components/GetPaidPanel";
import DueChip from "@/components/DueChip";
import { getPaidStyles as s } from "@/assets/dummyStyles";

const amountOf = (inv) => Number(inv.total ?? 0) || 0;

function sumBy(list, pick) {
  const by = {};
  list.forEach((x) => {
    const c = x.inv.currency || "USD";
    by[c] = (by[c] || 0) + pick(x);
  });
  const parts = Object.entries(by).map(([c, n]) => formatMoney(n, c));
  return parts.length ? parts.join(" + ") : formatMoney(0, "INR");
}

// Every unpaid invoice, most late first, with the reminder to send next.
export default function GetPaid() {
  const { profile } = useBusinessProfile();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [onlyToday, setOnlyToday] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch(`${API_BASE}/api/invoices`, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error();
      const json = await res.json().catch(() => null);
      setInvoices(Array.isArray(json?.data) ? json.data : []);
      setError("");
    } catch {
      setError("We couldn't load your invoices. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => !cancelled && load());
    const onChanged = () => load();
    window.addEventListener("invoices:changed", onChanged);
    return () => {
      cancelled = true;
      window.removeEventListener("invoices:changed", onChanged);
    };
  }, [load]);

  const rows = useMemo(() => {
    return invoices
      .filter(isOutstanding)
      .map((inv) => {
        const plan = reminderPlan(inv);
        const late = -(daysFromToday(baseDueDate(inv)) ?? 0);
        return { inv, plan, late, interest: invoiceInterest(inv, profile) };
      })
      .sort((a, b) => b.late - a.late);
  }, [invoices, profile]);

  const shown = onlyToday ? rows.filter((r) => r.plan.current) : rows;
  const chaseCount = rows.filter((r) => r.plan.current).length;
  const lateRows = rows.filter((r) => r.late > 0);

  return (
    <div>
      <div className={s.header}>
        <div>
          <h1 className={s.title}>Get paid</h1>
          <p className={s.subtitle}>
            Everyone who still owes you, most late first. Open an invoice to send the next reminder on WhatsApp or email.
          </p>
        </div>
        <div className={s.segmented} role="group" aria-label="Show">
          {[
            [false, `All unpaid (${rows.length})`],
            [true, `Chase today (${chaseCount})`],
          ].map(([val, label]) => (
            <button key={label} type="button" aria-pressed={onlyToday === val} onClick={() => setOnlyToday(val)} className={`${s.segment} ${onlyToday === val ? s.segmentOn : s.segmentOff}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p className="m-0 mb-4 px-4 py-3 rounded-xl bg-stamp-late-bg text-stamp-late-ink font-bold" role="alert">
          {error}
        </p>
      )}

      {!loading && rows.length > 0 && (
        <div className={s.summary}>
          <div className={s.stat}>
            <p className={s.statLabel}>Owed to you</p>
            <p className={s.statValue}>{sumBy(rows, (r) => amountOf(r.inv))}</p>
          </div>
          <div className={s.stat}>
            <p className={s.statLabel}>Late ({lateRows.length})</p>
            <p className={`${s.statValue} text-stamp-late-ink`}>{sumBy(lateRows, (r) => amountOf(r.inv))}</p>
          </div>
          <div className={s.stat}>
            <p className={s.statLabel}>MSMED interest so far</p>
            <p className={s.statValue}>{sumBy(rows.filter((r) => r.interest), (r) => r.interest.interest)}</p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="paper h-[320px] animate-pulse" aria-busy="true" />
      ) : shown.length === 0 ? (
        <div className={s.empty}>
          <h2 className="m-0 text-2xl font-bold">{rows.length ? "No reminders due today" : "Nobody owes you anything"}</h2>
          <p className="m-0 mt-2 text-ink-soft">
            {rows.length ? "Check back tomorrow, or switch to all unpaid invoices." : "Unpaid invoices show up here with the next reminder to send."}
          </p>
        </div>
      ) : (
        <ul className={`${s.list} m-0 list-none`}>
          {shown.map(({ inv, plan, interest }) => {
            const client = normalizeClient(inv.client);
            const next = plan.current || plan.upcoming;
            return (
              <li key={invoiceKey(inv)} className={s.row}>
                <div className="min-w-0">
                  <p className={s.rowTitle}>{client.name || "No client name"}</p>
                  <p className={s.rowSub}>
                    {inv.invoiceNumber} · {formatMoney(amountOf(inv), inv.currency)}
                  </p>
                </div>
                <div>
                  <DueChip dueDate={baseDueDate(inv)} status={inv.status} />
                </div>
                <div className="min-w-0">
                  <p className={`m-0 text-sm font-bold ${plan.current ? "text-stamp-late-ink" : "text-ink-soft"}`}>
                    {plan.current ? `Send: ${plan.current.label}` : next ? `Next: ${next.label}` : "All reminders sent"}
                  </p>
                  {interest && <p className={s.rowSub}>+ {formatMoney(interest.interest, inv.currency)} interest</p>}
                </div>
                <Link href={invoicePath(inv)} className={s.textLink}>
                  Open <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
