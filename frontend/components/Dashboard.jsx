"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Building2, FilePlus2, Sparkles, CheckCircle2, X, ArrowRight, BellRing } from "lucide-react";
import { API_BASE, apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { addDaysISO, daysFromToday, formatDate, formatMoney, isOutstanding, parseDate, todayISO } from "@/lib/format";
import { normalizeClient, useBusinessProfile } from "@/lib/invoice";
import { useSpringNumber } from "@/lib/motion";
import { useStoredFlag } from "@/lib/storedFlag";
import { invoiceKey, invoicePath, useInvoiceActions } from "@/lib/useInvoiceActions";
import { burstConfetti } from "@/components/fx/confetti";
import DueChip from "@/components/DueChip";
import { reminderPlan } from "@/lib/reminders";
import { useModules } from "@/lib/modules";
import { dashboardStyles as s } from "@/assets/dummyStyles";

const DAYS = 30;

const amountOf = (inv) => Number(inv.total ?? inv.amount ?? 0) || 0;

function sumByCurrency(list) {
  const by = {};
  list.forEach((inv) => {
    const c = inv.currency || "USD";
    by[c] = (by[c] || 0) + amountOf(inv);
  });
  return by;
}

function moneyList(by) {
  const parts = Object.entries(by).map(([c, n]) => formatMoney(n, c));
  if (parts.length <= 1) return parts[0] || formatMoney(0, "USD");
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export default function Dashboard() {
  const router = useRouter();
  const { user } = useAuth();
  const { isOn } = useModules();
  const getPaidOn = isOn("getPaid");
  const { profile, loaded: profileLoaded } = useBusinessProfile();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [triedAi] = useStoredFlag("pti_tried_ai");
  const [checklistDone, setChecklistDone] = useStoredFlag("pti_checklist_done");

  const fetchInvoices = useCallback(async () => {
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
    Promise.resolve().then(() => !cancelled && fetchInvoices());
    const onChanged = () => fetchInvoices();
    window.addEventListener("invoices:changed", onChanged);
    return () => {
      cancelled = true;
      window.removeEventListener("invoices:changed", onChanged);
    };
  }, [fetchInvoices]);

  const { setStatus } = useInvoiceActions({ onChange: fetchInvoices });

  const stats = useMemo(() => {
    const outstanding = invoices.filter(isOutstanding);
    const late = outstanding.filter((i) => String(i.status).toLowerCase() === "overdue" || (daysFromToday(i.dueDate) ?? 1) < 0);
    const thisWeek = outstanding.filter((i) => {
      const d = daysFromToday(i.dueDate);
      return d !== null && d >= 0 && d <= 7;
    });
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    const paidThisMonth = invoices.filter((i) => {
      if (String(i.status).toLowerCase() !== "paid") return false;
      const paidAt = [...(i.statusHistory || [])].reverse().find((h) => h.status === "paid")?.at || i.updatedAt;
      return paidAt && new Date(paidAt) >= monthStart;
    });
    const chase = outstanding.filter((i) => reminderPlan(i).current);
    return { outstanding, late, thisWeek, paidThisMonth, chase, owedBy: sumByCurrency(outstanding), paidBy: sumByCurrency(paidThisMonth) };
  }, [invoices]);

  const steps = [
    { done: Boolean(profile?.businessName), label: "Add your business details", hint: "Your name, logo and colours go on every invoice.", href: "/app/business", Icon: Building2 },
    { done: invoices.length > 0, label: "Make your first invoice", hint: "Start blank, or copy one you send often.", href: "/app/create-invoice", Icon: FilePlus2 },
    { done: triedAi, label: "Try describing a job to the AI", hint: "One sentence becomes a whole invoice.", href: "/app/invoices?ai=1", Icon: Sparkles },
  ];
  const doneCount = steps.filter((x) => x.done).length;
  const showChecklist = !checklistDone && profileLoaded && !loading;

  const first = (user?.name || "").trim().split(/\s+/)[0] || "";
  const owedUsd = stats.owedBy.USD || 0;
  const springOwed = useSpringNumber(owedUsd);
  const owedText = Object.keys(stats.owedBy).length <= 1 && (stats.owedBy.USD !== undefined || !Object.keys(stats.owedBy).length)
    ? formatMoney(loading ? 0 : springOwed, "USD")
    : moneyList(stats.owedBy);

  const recent = [...invoices].sort((a, b) => Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0)).slice(0, 5);

  return (
    <div className="flex flex-col gap-8">
      {/* The sentence */}
      <section aria-labelledby="dash-title">
        <p className="m-0 text-ink-soft font-bold">
          {greeting()}
          {first ? `, ${first}` : ""}
        </p>
        <h1 id="dash-title" className={s.sentence}>
          {loading ? (
            "Adding things up…"
          ) : stats.outstanding.length === 0 ? (
            invoices.length ? "You're all caught up. Nobody owes you anything right now." : "Let's get you paid."
          ) : (
            <>
              You&apos;re owed <span className="tabular whitespace-nowrap">{owedText}</span>.
            </>
          )}
        </h1>
        {!loading && stats.outstanding.length > 0 && (
          <p className={s.subSentence}>
            {stats.thisWeek.length > 0
              ? `${stats.thisWeek.length} invoice${stats.thisWeek.length === 1 ? " is" : "s are"} due this week`
              : "Nothing is due this week"}
            {stats.late.length > 0 ? (
              <>
                {" and "}
                <Link href={getPaidOn ? "/app/get-paid" : "/app/invoices"} className="font-bold text-stamp-late-ink underline decoration-2 underline-offset-4">
                  {stats.late.length} {stats.late.length === 1 ? "is" : "are"} late
                </Link>
              </>
            ) : null}
            .
            {stats.paidThisMonth.length > 0 && ` You've been paid ${moneyList(stats.paidBy)} this month.`}
          </p>
        )}
        {error && (
          <div className={s.error} role="alert">
            <p className="m-0">{error}</p>
            <button type="button" onClick={fetchInvoices} className={s.secondaryButton}>
              Try again
            </button>
          </div>
        )}
      </section>

      {/* Reminders due today */}
      {!loading && getPaidOn && stats.chase.length > 0 && (
        <Link href="/app/get-paid" className={s.chaseCard}>
          <span className={s.chaseIcon} aria-hidden="true">
            <BellRing className="w-5 h-5" />
          </span>
          <span className="min-w-0">
            <span className="block font-display font-bold text-xl">
              Chase today ({stats.chase.length})
            </span>
            <span className="block text-ink-soft">
              {stats.chase.length === 1 ? "1 client is" : `${stats.chase.length} clients are`} due a reminder. Send it on WhatsApp or email in one click.
            </span>
          </span>
          <ArrowRight className="w-5 h-5 ml-auto shrink-0" aria-hidden="true" />
        </Link>
      )}

      {/* Welcome checklist */}
      {showChecklist && (
        <section className={s.checklist} aria-labelledby="check-title">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="check-title" className={s.cardTitle}>
                {doneCount === steps.length ? "You're all set up" : "Get set up in three steps"}
              </h2>
              <p className="m-0 mt-1 text-ink-soft">
                {doneCount} of {steps.length} done
              </p>
            </div>
            <button
              type="button"
              onClick={(e) => {
                if (doneCount === steps.length) {
                  const r = e.currentTarget.getBoundingClientRect();
                  burstConfetti({ x: r.left, y: r.top });
                }
                setChecklistDone(true);
              }}
              className={s.iconButton}
              aria-label={doneCount === steps.length ? "Close the checklist" : "Hide the checklist"}
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
          <div className={s.progress} aria-hidden="true">
            <div className={s.progressBar} style={{ width: `${(doneCount / steps.length) * 100}%` }} />
          </div>
          <ol className="list-none m-0 mt-4 p-0 grid gap-2 md:grid-cols-3">
            {steps.map(({ done, label, hint, href, Icon }) => (
              <li key={label}>
                <Link href={href} className={`${s.step} ${done ? s.stepDone : ""}`} aria-label={`${label}${done ? ", done" : ""}`}>
                  <span className={`${s.stepIcon} ${done ? "bg-stamp-paid text-white" : "bg-desk text-ink"}`} aria-hidden="true">
                    {done ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                  </span>
                  <span className="min-w-0">
                    <span className={`block font-bold ${done ? "line-through decoration-ink-faint text-ink-soft" : ""}`}>{label}</span>
                    <span className="block text-sm text-ink-soft">{hint}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* 30-day due timeline */}
      {!loading && invoices.length > 0 && (
        <section className={s.card} aria-labelledby="timeline-title">
          <div className="flex items-end justify-between gap-3 flex-wrap">
            <div>
              <h2 id="timeline-title" className={s.cardTitle}>The next 30 days</h2>
              <p className="m-0 mt-1 text-ink-soft">When money is due to come in. Each block is an invoice; select one to open it.</p>
            </div>
            <Legend />
          </div>
          <Timeline invoices={stats.outstanding} onOpen={(inv) => router.push(invoicePath(inv))} />
        </section>
      )}

      {/* Recent */}
      {!loading && invoices.length > 0 && (
        <section className={s.card} aria-labelledby="recent-title">
          <div className="flex items-center justify-between gap-3">
            <h2 id="recent-title" className={s.cardTitle}>Recent invoices</h2>
            <Link href="/app/invoices" className={s.textLink}>
              See all <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
          <ul className="list-none m-0 mt-3 p-0">
            {recent.map((inv) => {
              const c = normalizeClient(inv.client);
              return (
                <li key={invoiceKey(inv)} className={s.recentRow}>
                  <Link href={invoicePath(inv)} className="min-w-0 flex-1 rounded-lg">
                    <span className="block font-bold truncate">{c.name || "No client name"}</span>
                    <span className="block text-sm text-ink-soft tabular">{inv.invoiceNumber}</span>
                  </Link>
                  <DueChip dueDate={inv.dueDate} status={inv.status} className="hidden sm:inline-flex" />
                  <span className="w-[110px] text-right font-display font-bold tabular">{formatMoney(amountOf(inv), inv.currency)}</span>
                  {isOutstanding(inv) ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        const r = e.currentTarget.getBoundingClientRect();
                        setStatus(inv, "paid", {
                          apply: (st) => setInvoices((list) => list.map((x) => (invoiceKey(x) === invoiceKey(inv) ? { ...x, status: st } : x))),
                          point: { x: r.left + r.width / 2, y: r.top },
                        });
                      }}
                      className={s.paidButton}
                      aria-label={`Mark ${inv.invoiceNumber} paid`}
                      title="Mark paid"
                    >
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  ) : (
                    <span className="w-10" aria-hidden="true" />
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

function Legend() {
  return (
    <ul className="list-none m-0 p-0 flex gap-4 text-sm text-ink-soft">
      {[
        ["bg-stamp-late", "Late"],
        ["bg-stamp-soon", "This week"],
        ["bg-ultra", "Later"],
      ].map(([c, l]) => (
        <li key={l} className="flex items-center gap-1.5">
          <span className={`w-3 h-3 rounded-sm ${c}`} aria-hidden="true" />
          {l}
        </li>
      ))}
    </ul>
  );
}

// One column per day for the next 30 days, plus a "late" column on the left.
function Timeline({ invoices, onOpen }) {
  const today = todayISO();
  const late = [];
  const days = Array.from({ length: DAYS }, () => []);
  const later = [];
  invoices.forEach((inv) => {
    const d = daysFromToday(inv.dueDate);
    if (String(inv.status).toLowerCase() === "overdue" || (d !== null && d < 0)) late.push(inv);
    else if (d !== null && d < DAYS) days[d].push(inv);
    else later.push(inv);
  });
  const max = Math.max(1, late.length, ...days.map((x) => x.length));
  const block = (inv, tone) => {
    const c = normalizeClient(inv.client);
    const label = `${c.name || "No client"}, ${inv.invoiceNumber}, ${formatMoney(amountOf(inv), inv.currency)}, due ${formatDate(inv.dueDate) || "date not set"}`;
    return (
      <button key={invoiceKey(inv)} type="button" onClick={() => onOpen(inv)} title={label} aria-label={label} className={`${s.block} ${tone}`}>
        <span aria-hidden="true">{(c.name || "?").charAt(0).toUpperCase()}</span>
      </button>
    );
  };

  return (
    <div className="mt-5 overflow-x-auto -mx-2 px-2 pb-2">
      <div className="min-w-[560px]">
        <div className="grid gap-[3px] items-end" style={{ gridTemplateColumns: `56px repeat(${DAYS}, minmax(0, 1fr))`, height: `${Math.max(3, max) * 26 + 8}px` }}>
          <div className={s.lateCol}>{late.map((inv) => block(inv, "bg-stamp-late"))}</div>
          {days.map((list, i) => (
            <div key={i} className={`${s.dayCol} ${i === 0 ? "bg-ultra-soft/60" : parseDate(addDaysISO(today, i)).getDay() % 6 === 0 ? "bg-desk/70" : ""}`}>
              {list.map((inv) => block(inv, i <= 7 ? "bg-stamp-soon" : "bg-ultra"))}
            </div>
          ))}
        </div>
        <div className="grid gap-[3px] mt-1.5 text-[12px] text-ink-soft font-bold" style={{ gridTemplateColumns: `56px repeat(${DAYS}, minmax(0, 1fr))` }}>
          <span className="text-stamp-late-ink">Late</span>
          {Array.from({ length: DAYS }, (_, i) => (
            <span key={i} className="text-center">
              {i === 0 ? "Today" : i % 7 === 0 ? formatDate(addDaysISO(today, i), { day: "numeric", month: "short" }) : ""}
            </span>
          ))}
        </div>
        {later.length > 0 && (
          <p className="m-0 mt-3 text-sm text-ink-soft">
            Plus {later.length} invoice{later.length === 1 ? "" : "s"} due later or with no due date.
          </p>
        )}
      </div>
    </div>
  );
}
