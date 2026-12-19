"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Check, Copy, ExternalLink, Printer } from "lucide-react";
import { formatDate, formatMoney, todayISO } from "@/lib/format";
import { normalizeClient, useBusinessProfile } from "@/lib/invoice";
import { BANK_RATE } from "@/lib/msmeInterest";
import { STAGES } from "@/lib/reminders";
import { invoicePath } from "@/lib/useInvoiceActions";
import { useToast } from "@/components/fx/Toaster";
import { CaseMissing, RecoveryGate, claimRows, useRecoveryCase } from "@/components/DemandNotice";
import { getPaidStyles as s, invoicePreviewStyles as ps } from "@/assets/dummyStyles";

// Delayed-payment applications used to be filed on MSME Samadhaan. Since late
// 2026 its home page sends new applications to the MSME ODR portal. Checked on
// 2026-12-19: samadhaan.msme.gov.in banner, and the ODR portal FAQ (Udyam
// registration is mandatory, no PO/agreement needed, several invoices can be
// filed together, no legal notice is required first, medium enterprises can't
// file, the Limitation Act applies). The filing form itself is behind a login,
// so the fields below are what such a filing asks for, not a copy of the form.
const ODR_URL = "https://odr.msme.gov.in/";
const SAMADHAAN_URL = "https://samadhaan.msme.gov.in/";
const CHECKED_ON = "2026-12-19";

const STAGE_LABEL = Object.fromEntries(STAGES.map((st) => [st.key, st.label]));
STAGE_LABEL.notice = "Demand notice";
const CHANNEL_LABEL = { whatsapp: "WhatsApp", email: "Email", copy: "Sent another way", print: "Printed / posted" };

function Field({ label, value }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(String(value ?? ""));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast({ message: "Couldn't copy. Select the text and copy it yourself.", tone: "error" });
    }
  }
  return (
    <div className={s.field}>
      <div className="min-w-0">
        <p className={s.fieldLabel}>{label}</p>
        <p className={s.fieldValue}>{value || <span className="text-ink-faint font-normal">Not set</span>}</p>
      </div>
      {value ? (
        <button type="button" onClick={copy} className={`${s.copyButton} no-print`} aria-label={`Copy ${label}`}>
          {copied ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
          {copied ? "Copied" : "Copy"}
        </button>
      ) : null}
    </div>
  );
}

// Everything a micro or small enterprise needs to file a delayed-payment
// application, ready to copy, plus a printable reminder log as evidence.
export default function SamadhaanPack() {
  const { id } = useParams() || {};
  const { profile } = useBusinessProfile();
  const { status, invoice, siblings } = useRecoveryCase(id);
  const [extra, setExtra] = useState({});

  const included = useMemo(() => (invoice ? [invoice, ...siblings.filter((x) => extra[x._id])] : []), [invoice, siblings, extra]);
  const rows = useMemo(() => claimRows(included, profile, { asOf: todayISO(), bankRate: BANK_RATE.rate }), [included, profile]);

  if (status === "loading") return <div className="paper max-w-[860px] h-[720px] animate-pulse" aria-busy="true" />;
  if (status === "missing") return <CaseMissing />;

  const p = profile || {};
  const client = normalizeClient(invoice.client);
  const currency = invoice.currency;
  const canFile = (p.enterpriseType === "micro" || p.enterpriseType === "small") && Boolean(p.udyamNumber);
  const principal = rows.reduce((n, r) => n + r.principal, 0);
  const interest = rows.reduce((n, r) => n + r.interest, 0);
  const log = included
    .flatMap((inv) => (inv.reminderLog || []).map((l) => ({ ...l, invoiceNumber: inv.invoiceNumber })))
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at));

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
          <h1 className={ps.title}>Delayed-payment filing pack</h1>
          <p className={ps.subtitle}>
            For a complaint against {client.name || "your client"} on the government&apos;s MSME ODR portal (formerly MSME Samadhaan). Copy each detail into the form.
          </p>
        </div>
      </div>

      {!canFile ? (
        <div className="paper max-w-[640px] p-6">
          <h2 className="m-0 font-display font-bold text-xl">This pack is for micro and small enterprises</h2>
          <p className="m-0 mt-2 text-ink-soft">
            Only micro and small enterprises with a Udyam registration can file a delayed-payment application.
            {p.enterpriseType === "medium"
              ? " Medium enterprises can still claim interest under the MSMED Act through a demand notice or the courts."
              : " Add your Udyam number and enterprise type in your business profile."}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/app/business" className={ps.secondaryButton}>Business profile</Link>
            <Link href={invoicePath(invoice, "/notice")} className={ps.primaryButton}>Demand notice</Link>
          </div>
        </div>
      ) : (
        <RecoveryGate invoice={invoice}>
          <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_300px] items-start">
            <div id="print-area" className="w-full min-w-0 max-w-[794px] grid gap-6">
              <section className="paper p-6" aria-labelledby="sp-you">
                <h2 id="sp-you" className={ps.panelTitle}>You (the supplier)</h2>
                <Field label="Udyam registration number" value={p.udyamNumber} />
                <Field label="Enterprise type" value={p.enterpriseType ? p.enterpriseType[0].toUpperCase() + p.enterpriseType.slice(1) : ""} />
                <Field label="Business name" value={p.businessName || invoice.fromBusinessName} />
                <Field label="GSTIN" value={p.taxId || invoice.fromTaxId} />
                <Field label="Mobile and email (OTPs go to the ones on your Udyam registration)" value={[p.phone, p.email].filter(Boolean).join(" · ")} />
              </section>

              <section className="paper p-6" aria-labelledby="sp-buyer">
                <h2 id="sp-buyer" className={ps.panelTitle}>The buyer</h2>
                <Field label="Name" value={client.name} />
                <Field label="Address" value={client.address} />
                <Field label="GSTIN / PAN" value={client.taxId} />
                <Field label="Email" value={client.email} />
                <Field label="Phone" value={client.phone} />
              </section>

              <section className="paper p-6" aria-labelledby="sp-claim">
                <h2 id="sp-claim" className={ps.panelTitle}>The claim</h2>
                <table className={s.docTable}>
                  <thead>
                    <tr>
                      <th className={s.docTh}>Invoice</th>
                      <th className={s.docTh}>Date</th>
                      <th className={s.docTh}>Due</th>
                      <th className={`${s.docTh} text-right`}>Amount</th>
                      <th className={`${s.docTh} text-right`}>Interest</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.inv._id}>
                        <td className={s.docTd}>{r.inv.invoiceNumber}</td>
                        <td className={s.docTd}>{formatDate(r.inv.issueDate)}</td>
                        <td className={s.docTd}>{formatDate(r.appointedDay)}</td>
                        <td className={`${s.docTd} text-right`}>{formatMoney(r.principal, currency)}</td>
                        <td className={`${s.docTd} text-right`}>{formatMoney(r.interest, currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <Field label="Principal amount due" value={formatMoney(principal, currency)} />
                <Field label={`Interest claimed (MSMED Act s.16, ${BANK_RATE.rate * 3}% a year, as on ${formatDate(todayISO())})`} value={formatMoney(interest, currency)} />
                <Field label="Total claim" value={formatMoney(principal + interest, currency)} />
              </section>

              <section className="paper p-6" aria-labelledby="sp-log">
                <h2 id="sp-log" className={ps.panelTitle}>Reminders sent (evidence)</h2>
                {log.length === 0 ? (
                  <p className={s.note}>No reminders recorded yet. Send them from the Get paid panel on the invoice.</p>
                ) : (
                  <table className={s.docTable}>
                    <thead>
                      <tr>
                        <th className={s.docTh}>Date</th>
                        <th className={s.docTh}>Invoice</th>
                        <th className={s.docTh}>Reminder</th>
                        <th className={s.docTh}>How</th>
                      </tr>
                    </thead>
                    <tbody>
                      {log.map((l, i) => (
                        <tr key={`${l.at}-${i}`}>
                          <td className={s.docTd}>{formatDate(l.at)}</td>
                          <td className={s.docTd}>{l.invoiceNumber}</td>
                          <td className={s.docTd}>{STAGE_LABEL[l.stage] || l.stage}</td>
                          <td className={s.docTd}>{CHANNEL_LABEL[l.channel] || l.channel}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </section>
            </div>

            <aside className="no-print grid gap-6 items-start">
              <section className={ps.panel} aria-labelledby="sp-docs">
                <h2 id="sp-docs" className={ps.panelTitle}>Have these ready</h2>
                <ul className="m-0 mt-3 pl-5 text-sm leading-relaxed">
                  <li>
                    Each invoice as a PDF:{" "}
                    {rows.map((r, i) => (
                      <React.Fragment key={r.inv._id}>
                        {i > 0 && ", "}
                        <Link href={invoicePath(r.inv)} className={s.textLink}>{r.inv.invoiceNumber}</Link>
                      </React.Fragment>
                    ))}
                  </li>
                  <li>Proof of delivery or acceptance (delivery challan, email confirming the work)</li>
                  <li>Purchase order or agreement, if you have one (not required)</li>
                  <li>
                    This page printed, as the reminder log, and the{" "}
                    <Link href={invoicePath(invoice, "/notice")} className={s.textLink}>demand notice</Link>, if you sent one (not required)
                  </li>
                </ul>
              </section>

              {siblings.length > 0 && (
                <section className={ps.panel} aria-labelledby="sp-more">
                  <h2 id="sp-more" className={ps.panelTitle}>Other unpaid invoices</h2>
                  <p className={s.note}>One application can cover several invoices to the same buyer.</p>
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
                <a href={ODR_URL} target="_blank" rel="noopener noreferrer" className={`${ps.primaryButton} w-full`}>
                  Open the MSME ODR portal <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
                <button type="button" onClick={() => window.print()} className={`${ps.secondaryButton} w-full mt-3`}>
                  <Printer className="w-4 h-4" aria-hidden="true" /> Print this pack
                </button>
                <p className={s.note}>
                  New applications are filed on the ODR portal; older ones can be tracked on{" "}
                  <a href={SAMADHAAN_URL} target="_blank" rel="noopener noreferrer" className={s.textLink}>MSME Samadhaan</a>. Portal details checked on {formatDate(CHECKED_ON)}. Claims are subject to the Limitation Act, so don&apos;t wait too long.
                </p>
              </section>
            </aside>
          </div>
        </RecoveryGate>
      )}
    </div>
  );
}
