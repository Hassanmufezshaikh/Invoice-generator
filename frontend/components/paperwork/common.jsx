"use client";

import React from "react";
import Link from "next/link";
import { Plus, Trash2 } from "lucide-react";
import { createInvoiceStyles as f, getPaidStyles as g, invoicePreviewStyles as ps } from "@/assets/dummyStyles";

// Small pieces shared by the quotation, rent receipt and salary slip pages.

export function PageHeader({ title, subtitle, back, children }) {
  return (
    <>
      {back && (
        <div className={`${ps.topBar} no-print`}>
          <Link href={back.href} className={ps.backLink}>
            ← {back.label}
          </Link>
        </div>
      )}
      <div className={`${g.header} no-print`}>
        <div className="min-w-0">
          <h1 className={g.title}>{title}</h1>
          {subtitle && <p className={g.subtitle}>{subtitle}</p>}
        </div>
        {children && <div className="flex flex-wrap gap-3">{children}</div>}
      </div>
    </>
  );
}

export function ListShell({ loading, error, empty, children }) {
  if (loading) return <div className="paper h-[260px] animate-pulse" aria-busy="true" />;
  if (error) return <p className="paper p-6 m-0" role="alert">{error}</p>;
  const hasRows = React.Children.toArray(children).length > 0;
  if (!hasRows) return <div className={g.empty}>{empty}</div>;
  return <div className={g.list}>{children}</div>;
}

export function Missing({ what, href, label }) {
  return (
    <div className="paper max-w-[560px] p-8">
      <h1 className="m-0 font-display font-bold text-2xl">{what} not found</h1>
      <p className="m-0 mt-2 text-ink-soft">It may have been deleted, or the link is wrong.</p>
      <Link href={href} className="inline-block mt-4 font-bold text-ultra hover:underline">{label}</Link>
    </div>
  );
}

export function Field({ id, label, hint, children, className = "" }) {
  return (
    <div className={className}>
      <label className={f.label} htmlFor={id}>{label}</label>
      {children}
      {hint && <p className="m-0 mt-1 text-sm text-ink-soft">{hint}</p>}
    </div>
  );
}

export const inputClass = f.input;
export const textareaClass = f.textarea;

// Editable list of { label, amount } (salary earnings / deductions).
export function AmountRows({ title, rows, onChange, prefix = "₹", addLabel = "Add a line" }) {
  const set = (i, patch) => onChange(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <fieldset className="m-0 p-0 border-0 min-w-0">
      <legend className="font-bold mb-2">{title}</legend>
      <ul className="m-0 p-0 list-none grid gap-2">
        {rows.map((r, i) => (
          <li key={i} className="grid grid-cols-[minmax(0,1fr)_120px_36px] gap-2 items-center">
            <input aria-label={`${title} ${i + 1} name`} value={r.label} onChange={(e) => set(i, { label: e.target.value })} placeholder="e.g. Basic" className={f.input} />
            <div className={f.priceWrap}>
              <span className={f.pricePrefix} aria-hidden="true">{prefix}</span>
              <input
                aria-label={`${title} ${i + 1} amount`}
                inputMode="decimal"
                value={r.amount}
                onChange={(e) => /^\d*\.?\d{0,2}$/.test(e.target.value) && set(i, { amount: e.target.value })}
                className={f.priceInput}
              />
            </div>
            <button type="button" onClick={() => onChange(rows.filter((_, j) => j !== i))} className={f.removeButton} aria-label={`Remove ${r.label || "line"}`}>
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => onChange([...rows, { label: "", amount: "" }])} className={f.addButton}>
        <Plus className="w-4 h-4" aria-hidden="true" /> {addLabel}
      </button>
    </fieldset>
  );
}

export const toAmounts = (rows) =>
  (rows || []).map((r) => ({ label: String(r.label || "").trim(), amount: Number(r.amount) || 0 })).filter((r) => r.label);
export const sumAmounts = (rows) => toAmounts(rows).reduce((n, r) => n + r.amount, 0);

export function StatusPill({ status }) {
  const tone = {
    draft: "bg-desk text-ink-soft",
    sent: "bg-stamp-soon-bg text-stamp-soon-ink",
    accepted: "bg-stamp-paid-bg text-stamp-paid-ink",
    converted: "bg-stamp-paid-bg text-stamp-paid-ink",
    declined: "bg-stamp-late-bg text-stamp-late-ink",
  }[status] || "bg-desk text-ink-soft";
  const label = { converted: "Invoiced" }[status] || String(status || "draft").replace(/^./, (c) => c.toUpperCase());
  return <span className={`inline-flex px-2.5 py-1 rounded-full text-sm font-bold ${tone}`}>{label}</span>;
}
