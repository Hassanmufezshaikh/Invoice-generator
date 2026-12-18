"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Printer, Send } from "lucide-react";
import { API_BASE, apiFetch } from "@/lib/api";
import { addDaysISO, formatDate, formatMoney, isOutstanding, todayISO } from "@/lib/format";
import { computeTotals, normalizeClient, useBusinessProfile } from "@/lib/invoice";
import { BANK_RATE, msmeEligibility, msmeInterest } from "@/lib/msmeInterest";
import { useRecoveryAccess } from "@/lib/recovery";
import { invoiceKey, invoicePath } from "@/lib/useInvoiceActions";
import { useToast } from "@/components/fx/Toaster";
import UpgradeCard from "@/components/UpgradeCard";
import { getPaidStyles as s, invoicePreviewStyles as ps } from "@/assets/dummyStyles";

async function getJson(url) {
  try {
    const res = await apiFetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) return null;
    return (await res.json().catch(() => null))?.data ?? null;
  } catch {
    return null;
  }
}

// Same client: matching email, or matching name when there's no email.
export function sameClient(a, b) {
  const x = normalizeClient(a);
  const y = normalizeClient(b);
  if (x.email && y.email) return x.email.trim().toLowerCase() === y.email.trim().toLowerCase();
  return Boolean(x.name) && x.name.trim().toLowerCase() === y.name.trim().toLowerCase();
}

// Loads the invoice, every other unpaid invoice of the same client, and the
// recovery-pack access. Shared by the demand notice and the Samadhaan pack.
export function useRecoveryCase(id) {
  const [state, setState] = useState({ status: "loading", invoice: null, siblings: [] });
  useEffect(() => {
    let cancelled = false;
    Promise.all([getJson(`${API_BASE}/api/invoices/${encodeURIComponent(id)}`), getJson(`${API_BASE}/api/invoices`)]).then(
      ([invoice, all]) => {
        if (cancelled) return;
        if (!invoice) {
          setState({ status: "missing", invoice: null, siblings: [] });
          return;
        }
        const siblings = (Array.isArray(all) ? all : []).filter(
          (x) => x._id !== invoice._id && isOutstanding(x) && x.currency === invoice.currency && sameClient(x.client, invoice.client)
        );
        setState({ status: "ready", invoice, siblings });
      }
    );
    return () => {
      cancelled = true;
    };
  }, [id]);
  return state;
}

// One row per invoice: principal, appointed day, interest (when eligible).
export function claimRows(invoices, profile, { asOf, bankRate }) {
  return invoices.map((inv) => {
    const { total } = computeTotals(inv.items, inv.taxPercent);
    const eligible = msmeEligibility(inv, profile).eligible;
    const r = msmeInterest({ principal: total, acceptanceDate: inv.issueDate, dueDate: inv.dueDate, asOf, bankRate });
    return {
      inv,
      principal: total,
      appointedDay: r.appointedDay,
      daysLate: r.daysLate,
      interest: eligible ? r.interest : 0,
      annualRate: r.annualRate,
    };
  });
}

export function RecoveryGate({ invoice, children }) {
  const access = useRecoveryAccess(invoice?._id);
  if (access.status === "loading") return <div className="paper h-[400px] animate-pulse" aria-busy="true" />;
  if (access.status !== "unlocked") {
    return (
      <div className="max-w-[560px]">
        <UpgradeCard status={access.status} onUnlock={access.unlock} source="document" />
      </div>
    );
  }
  return children;
}

export function CaseMissing() {
  return (
    <div className="paper max-w-[520px] mx-auto p-10 text-center">
      <h1 className="m-0 text-2xl font-bold">We couldn&apos;t find that invoice</h1>
      <Link href="/app/get-paid" className={`${ps.primaryButton} mt-6`}>
        Go to Get paid
      </Link>
    </div>
  );
}

// Printable demand notice under the MSMED Act, for one client's unpaid invoices.
export default function DemandNotice() {
  const { id } = useParams() || {};
  const toast = useToast();
  const { profile } = useBusinessProfile();
  const { status, invoice, siblings } = useRecoveryCase(id);

  const [extra, setExtra] = useState({}); // other invoice ids to include
  const [noticeDate, setNoticeDate] = useState(todayISO());
  const [payDays, setPayDays] = useState("15");
  const [bankRate, setBankRate] = useState(String(BANK_RATE.rate));
  const [toBlock, setToBlock] = useState(null);
  const [note, setNote] = useState("");
  const [logging, setLogging] = useState(false);

  const included = useMemo(
    () => (invoice ? [invoice, ...siblings.filter((x) => extra[x._id])] : []),
    [invoice, siblings, extra]
  );
  const rows = useMemo(
    () => claimRows(included, profile, { asOf: noticeDate, bankRate: Number(bankRate) || 0 }),
    [included, profile, noticeDate, bankRate]
  );

  if (status === "loading") return <div className="paper max-w-[860px] h-[720px] animate-pulse" aria-busy="true" />;
  if (status === "missing") return <CaseMissing />;

  const p = profile || {};
  const client = normalizeClient(invoice.client);
  const currency = invoice.currency;
  const eligible = msmeEligibility(invoice, profile).eligible;
  const council = eligible && (p.enterpriseType === "micro" || p.enterpriseType === "small");
  const principal = rows.reduce((n, r) => n + r.principal, 0);
  const interest = rows.reduce((n, r) => n + r.interest, 0);
  const total = principal + interest;
  const payBy = formatDate(addDaysISO(noticeDate, Number(payDays) || 15));
  const annualRate = (Number(bankRate) || 0) * 3;
  const to = toBlock ?? [client.name, client.address, client.taxId ? `GSTIN/PAN: ${client.taxId}` : "", client.email].filter(Boolean).join("\n");
  const sender = p.signatureName || p.businessName || invoice.fromBusinessName;

  async function markSent() {
    setLogging(true);
    try {
      const res = await apiFetch(`${API_BASE}/api/invoices/${encodeURIComponent(invoiceKey(invoice))}/reminders`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ stage: "notice", channel: "print" }),
      });
      if (!res.ok) throw new Error();
      toast({ message: "Demand notice recorded as sent.", tone: "success" });
    } catch {
      toast({ message: "Couldn't save that. Try again.", tone: "error" });
    } finally {
      setLogging(false);
    }
  }

  return (
    <div className="max-w-[1120px] mx-auto">
      <style>{`@media print { @page { size: A4; margin: 16mm; } }`}</style>
      <div className={`${ps.topBar} no-print`}>
        <Link href={invoicePath(invoice)} className={ps.backLink}>
          <ArrowLeft className="w-4 h-4" aria-hidden="true" /> {invoice.invoiceNumber}
        </Link>
      </div>
      <div className={`${ps.header} no-print`}>
        <div>
          <h1 className={ps.title}>Demand notice</h1>
          <p className={ps.subtitle}>To {client.name || "your client"}. Check every detail, then print or save as PDF and send it by email, registered post or courier.</p>
        </div>
      </div>

      <RecoveryGate invoice={invoice}>
        <p className="no-print m-0 mb-6 px-4 py-3 rounded-xl bg-highlighter-soft text-sm font-bold max-w-[794px]">
          This is a template, not legal advice. Have a lawyer review the notice before you send it.
        </p>
        <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_300px] items-start">
          <div id="print-area" className="w-full min-w-0 max-w-[794px]">
            <article className={s.docPaper}>
              <header className="text-center">
                <p className="m-0 font-display font-extrabold text-xl">{p.businessName || invoice.fromBusinessName}</p>
                <p className="m-0 text-sm whitespace-pre-line">{p.address || invoice.fromAddress}</p>
                <p className="m-0 text-sm">
                  {[p.email || invoice.fromEmail, p.phone || invoice.fromPhone].filter(Boolean).join(" · ")}
                </p>
                <p className="m-0 text-sm">
                  {[p.taxId || invoice.fromTaxId ? `GSTIN: ${p.taxId || invoice.fromTaxId}` : "", p.udyamNumber ? `Udyam: ${p.udyamNumber}` : ""]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </header>
              <hr className="my-5 border-line" />

              <p className="m-0 text-right">Date: {formatDate(noticeDate)}</p>
              <p className="m-0 mt-4 font-bold">To,</p>
              <p className="m-0 whitespace-pre-line">{to}</p>

              <p className="m-0 mt-5 font-bold">
                Subject: Demand for payment of {formatMoney(total, currency)} outstanding under {rows.length === 1 ? `invoice ${invoice.invoiceNumber}` : `${rows.length} invoices`}
                {eligible ? ", with interest under Sections 15 and 16 of the MSMED Act, 2006" : ""}
              </p>

              <p className="mt-4">Dear Sir/Madam,</p>
              <p>
                We supplied goods/services to you under the invoice{rows.length === 1 ? "" : "s"} listed below. Despite our reminders, the amount remains unpaid past the due date.
              </p>
              {eligible && (
                <p>
                  We are a {p.enterpriseType ? `${p.enterpriseType} ` : ""}enterprise registered under Udyam number {p.udyamNumber}. Under Section 15 of the Micro, Small and Medium Enterprises Development Act, 2006, payment was due on the agreed date, and in no case later than 45 days from acceptance. Under Section 16, you are liable to pay compound interest with monthly rests at three times the Bank Rate notified by the Reserve Bank of India ({annualRate}% a year at a Bank Rate of {Number(bankRate) || 0}%), from the appointed day until payment.
                </p>
              )}

              <table className={s.docTable}>
                <thead>
                  <tr>
                    <th className={s.docTh}>Invoice</th>
                    <th className={s.docTh}>Date</th>
                    <th className={s.docTh}>Due</th>
                    <th className={`${s.docTh} text-right`}>Amount</th>
                    {eligible && <th className={`${s.docTh} text-right`}>Interest</th>}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.inv._id}>
                      <td className={s.docTd}>{r.inv.invoiceNumber}</td>
                      <td className={s.docTd}>{formatDate(r.inv.issueDate)}</td>
                      <td className={s.docTd}>{formatDate(r.appointedDay)}</td>
                      <td className={`${s.docTd} text-right`}>{formatMoney(r.principal, currency)}</td>
                      {eligible && <td className={`${s.docTd} text-right`}>{formatMoney(r.interest, currency)}</td>}
                    </tr>
                  ))}
                  <tr>
                    <td className={`${s.docTd} font-bold`} colSpan={3}>Total payable as on {formatDate(noticeDate)}</td>
                    <td className={`${s.docTd} text-right font-bold`}>{formatMoney(principal, currency)}</td>
                    {eligible && <td className={`${s.docTd} text-right font-bold`}>{formatMoney(interest, currency)}</td>}
                  </tr>
                </tbody>
              </table>
              {eligible && (
                <p className="mt-3 font-bold">
                  Total: {formatMoney(total, currency)} (interest continues to accrue until payment).
                </p>
              )}

              <p className="mt-4">
                We call upon you to pay {formatMoney(total, currency)} by {payBy}.
                {council
                  ? " If the amount is not received by then, we will refer the matter to the Micro and Small Enterprises Facilitation Council under Section 18 of the MSMED Act, 2006, and take such further action as is open to us, at your cost and risk."
                  : " If the amount is not received by then, we will take such further action as is open to us, at your cost and risk."}
              </p>
              {note && <p className="whitespace-pre-line">{note}</p>}

              <p className="mt-8 m-0">Yours faithfully,</p>
              <div className="flex items-end gap-6 mt-2 min-h-[64px]">
                {p.signatureUrl && <img src={p.signatureUrl} alt="" className="h-14 object-contain" />}
                {p.stampUrl && <img src={p.stampUrl} alt="" className="h-20 object-contain opacity-90" />}
              </div>
              <p className="m-0 font-bold">{sender}</p>
              {p.signatureTitle && <p className="m-0">{p.signatureTitle}</p>}
              <p className="m-0">For {p.businessName || invoice.fromBusinessName}</p>
            </article>
          </div>

          <aside className="no-print grid gap-6 items-start">
            <section className={ps.panel} aria-labelledby="notice-opts">
              <h2 id="notice-opts" className={ps.panelTitle}>Details</h2>
              <div className="mt-3 grid gap-3">
                <div>
                  <label className={s.label} htmlFor="n-date">Notice date</label>
                  <input id="n-date" type="date" value={noticeDate} onChange={(e) => setNoticeDate(e.target.value || todayISO())} className={s.input} />
                </div>
                <div>
                  <label className={s.label} htmlFor="n-days">Days to pay</label>
                  <input id="n-days" inputMode="numeric" value={payDays} onChange={(e) => /^\d{0,3}$/.test(e.target.value) && setPayDays(e.target.value)} className={s.input} />
                </div>
                {eligible && (
                  <div>
                    <label className={s.label} htmlFor="n-rate">RBI Bank Rate (%)</label>
                    <input id="n-rate" inputMode="decimal" value={bankRate} onChange={(e) => /^\d*\.?\d{0,2}$/.test(e.target.value) && setBankRate(e.target.value)} className={s.input} />
                    <p className={s.note}>{BANK_RATE.rate}% on {formatDate(BANK_RATE.asOf)}.</p>
                  </div>
                )}
                <div>
                  <label className={s.label} htmlFor="n-to">Addressed to</label>
                  <textarea id="n-to" rows={4} value={to} onChange={(e) => setToBlock(e.target.value)} className={s.input} />
                </div>
                <div>
                  <label className={s.label} htmlFor="n-note">Extra paragraph (optional)</label>
                  <textarea id="n-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} className={s.input} />
                </div>
              </div>
              {!eligible && <p className={s.note}>{msmeEligibility(invoice, profile).reason}</p>}
            </section>

            {siblings.length > 0 && (
              <section className={ps.panel} aria-labelledby="notice-more">
                <h2 id="notice-more" className={ps.panelTitle}>Other unpaid invoices</h2>
                <p className={s.note}>Add them to the same notice.</p>
                <ul className="m-0 mt-2 p-0 list-none">
                  {siblings.map((x) => (
                    <li key={x._id}>
                      <label className="flex items-center gap-2 py-1.5 cursor-pointer">
                        <input type="checkbox" checked={Boolean(extra[x._id])} onChange={(e) => setExtra((m) => ({ ...m, [x._id]: e.target.checked }))} />
                        <span className="font-bold">{x.invoiceNumber}</span>
                        <span className="ml-auto text-sm text-ink-soft tabular">{formatMoney(x.total, x.currency)}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className={ps.panel}>
              <button type="button" onClick={() => window.print()} className={`${ps.primaryButton} w-full`}>
                <Printer className="w-4 h-4" aria-hidden="true" /> Print or save as PDF
              </button>
              <button type="button" onClick={markSent} disabled={logging} className={`${ps.secondaryButton} w-full mt-3`}>
                <Send className="w-4 h-4" aria-hidden="true" /> {logging ? "Saving…" : "Mark notice as sent"}
              </button>
              {council && (
                <Link href={invoicePath(invoice, "/samadhaan")} className={`${s.textLink} mt-4`}>
                  Next: delayed-payment filing pack (MSME ODR)
                </Link>
              )}
            </section>
          </aside>
        </div>
      </RecoveryGate>
    </div>
  );
}
