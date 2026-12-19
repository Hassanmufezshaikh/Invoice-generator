"use client";

import React, { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { CURRENCIES, addDaysISO, currencySymbol, formatMoney, todayISO } from "@/lib/format";
import { computeTotals, paperData, useBusinessProfile } from "@/lib/invoice";
import { pw, usePaperDoc } from "@/lib/paperwork";
import { useToast } from "@/components/fx/Toaster";
import InvoicePaper from "@/components/paper/InvoicePaper";
import { Field, Missing, PageHeader } from "@/components/paperwork/common";
import AccentPicker from "@/components/AccentPicker";
import { createInvoiceStyles as f } from "@/assets/dummyStyles";

const DECIMAL = /^\d*\.?\d{0,2}$/;
let nextId = 1;
const newItem = () => ({ id: `q${Date.now()}-${nextId++}`, description: "", qty: "1", unitPrice: "" });

function blank(profile) {
  const today = todayISO();
  return {
    client: { name: "", email: "", phone: "", address: "", taxId: "" },
    items: [newItem()],
    taxPercent: String(profile?.defaultTaxPercent ?? 0),
    currency: "INR",
    issueDate: today,
    validUntil: addDaysISO(today, 15),
    notes: "",
    brandColor: "",
  };
}

function fromDoc(doc) {
  return {
    ...doc,
    client: { name: "", email: "", phone: "", address: "", taxId: "", ...(doc.client || {}) },
    items: (doc.items || []).map((it) => ({ ...it, qty: String(it.qty), unitPrice: String(it.unitPrice) })),
    taxPercent: String(doc.taxPercent ?? 0),
  };
}

// Create or edit a quotation, with the quotation sheet beside the form.
export default function QuoteEditor() {
  const { id } = useParams() || {};
  const router = useRouter();
  const toast = useToast();
  const { profile } = useBusinessProfile();
  const { status, doc } = usePaperDoc("quotes", id || null);
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);

  if (status === "loading") return <div className="paper h-[600px] animate-pulse" aria-busy="true" />;
  if (status === "missing") return <Missing what="Quotation" href="/app/quotes" label="Back to quotations" />;

  // Until the first edit, the form follows the loaded quote (or the profile defaults).
  const q = draft ?? (doc ? fromDoc(doc) : blank(profile));
  const set = (patch) => setDraft({ ...q, ...patch });
  const setClient = (k, v) => set({ client: { ...q.client, [k]: v } });
  const setItem = (i, patch) => set({ items: q.items.map((it, j) => (j === i ? { ...it, ...patch } : it)) });
  const items = q.items.map((it) => ({ ...it, qty: Number(it.qty) || 0, unitPrice: Number(it.unitPrice) || 0 }));
  const totals = computeTotals(items, Number(q.taxPercent) || 0);
  const symbol = currencySymbol(q.currency);
  const paper = paperData({ ...q, items, taxPercent: Number(q.taxPercent) || 0, invoiceNumber: doc?.quoteNumber || "", dueDate: q.validUntil }, profile);

  async function save() {
    if (!items.some((it) => it.description.trim())) {
      toast({ message: "Add at least one item with a description.", tone: "error" });
      return;
    }
    setSaving(true);
    const p = profile || {};
    const body = {
      client: q.client,
      items: items.filter((it) => it.description.trim()),
      taxPercent: Number(q.taxPercent) || 0,
      currency: q.currency,
      issueDate: q.issueDate,
      validUntil: q.validUntil,
      notes: q.notes,
      brandColor: q.brandColor || "",
      ...(doc ? {} : { fromBusinessName: p.businessName, fromEmail: p.email, fromAddress: p.address, fromPhone: p.phone, fromTaxId: p.taxId }),
    };
    const r = await pw.save("quotes", doc?.quoteNumber, body);
    setSaving(false);
    if (!r.ok) {
      toast({ message: r.message || "Couldn't save the quotation.", tone: "error" });
      return;
    }
    toast({ message: "Quotation saved.", tone: "success" });
    router.push(`/app/quotes/${encodeURIComponent(r.data.quoteNumber)}`);
  }

  return (
    <div>
      <PageHeader
        title={doc ? `Edit ${doc.quoteNumber}` : "New quotation"}
        back={{ href: doc ? `/app/quotes/${encodeURIComponent(doc.quoteNumber)}` : "/app/quotes", label: doc ? doc.quoteNumber : "Quotations" }}
      >
        <button type="button" onClick={save} disabled={saving} className={f.primaryButton}>
          {saving ? "Saving…" : "Save quotation"}
        </button>
      </PageHeader>

      <div className={f.layout}>
        <div className="grid gap-6 min-w-0">
          <section className={f.card} aria-labelledby="q-client">
            <h2 id="q-client" className={f.cardTitle}>Who is it for?</h2>
            <div className={f.grid2}>
              <Field id="q-name" label="Client name"><input id="q-name" value={q.client.name} onChange={(e) => setClient("name", e.target.value)} className={f.input} /></Field>
              <Field id="q-email" label="Email"><input id="q-email" type="email" value={q.client.email} onChange={(e) => setClient("email", e.target.value)} className={f.input} /></Field>
              <Field id="q-phone" label="Phone"><input id="q-phone" value={q.client.phone} onChange={(e) => setClient("phone", e.target.value)} className={f.input} /></Field>
              <Field id="q-tax" label="GSTIN or PAN"><input id="q-tax" value={q.client.taxId} onChange={(e) => setClient("taxId", e.target.value.toUpperCase())} placeholder="Optional" className={f.input} /></Field>
              <Field id="q-addr" label="Address" className="sm:col-span-2"><textarea id="q-addr" rows={2} value={q.client.address} onChange={(e) => setClient("address", e.target.value)} className={f.textarea} /></Field>
            </div>
          </section>

          <section className={f.card} aria-labelledby="q-items">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="q-items" className={f.cardTitle}>What are you quoting?</h2>
              <div className={f.segmented} role="group" aria-label="Currency">
                {CURRENCIES.map((c) => (
                  <button key={c.code} type="button" aria-pressed={q.currency === c.code} onClick={() => set({ currency: c.code })} className={`${f.segment} ${q.currency === c.code ? f.segmentOn : f.segmentOff}`}>
                    {c.symbol} {c.code}
                  </button>
                ))}
              </div>
            </div>
            <ul className="m-0 mt-4 p-0 list-none grid gap-3">
              {q.items.map((it, i) => (
                <li key={it.id || i} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_80px_130px_36px] items-center">
                  <input aria-label={`Item ${i + 1} description`} value={it.description} onChange={(e) => setItem(i, { description: e.target.value })} placeholder="What you'll do or supply" className={f.input} />
                  <input aria-label={`Item ${i + 1} quantity`} inputMode="decimal" value={it.qty} onChange={(e) => DECIMAL.test(e.target.value) && setItem(i, { qty: e.target.value })} className={`${f.input} text-center tabular`} />
                  <div className={f.priceWrap}>
                    <span className={f.pricePrefix} aria-hidden="true">{symbol}</span>
                    <input aria-label={`Item ${i + 1} price`} inputMode="decimal" value={it.unitPrice} onChange={(e) => DECIMAL.test(e.target.value) && setItem(i, { unitPrice: e.target.value })} className={f.priceInput} />
                  </div>
                  <button type="button" disabled={q.items.length < 2} onClick={() => set({ items: q.items.filter((_, j) => j !== i) })} className={f.removeButton} aria-label={`Remove item ${i + 1}`}>
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" onClick={() => set({ items: [...q.items, newItem()] })} className={f.addButton}>
              <Plus className="w-4 h-4" aria-hidden="true" /> Add a line
            </button>
            <div className={f.taxRow}>
              <label htmlFor="q-taxp" className="font-bold">GST / tax</label>
              <div className={f.priceWrap}>
                <input id="q-taxp" inputMode="decimal" value={q.taxPercent} onChange={(e) => DECIMAL.test(e.target.value) && Number(e.target.value || 0) <= 100 && set({ taxPercent: e.target.value })} className={`${f.priceInput} !pl-3 !pr-8 w-24`} />
                <span className={f.priceSuffix} aria-hidden="true">%</span>
              </div>
              {Number(q.taxPercent) > 0 && (
                <button type="button" onClick={() => set({ taxPercent: "0" })} className="text-sm font-bold text-ultra hover:underline">No GST</button>
              )}
              <span className="ml-auto font-bold tabular">{formatMoney(totals.total, q.currency)}</span>
            </div>
          </section>

          <section className={f.card} aria-labelledby="q-when">
            <h2 id="q-when" className={f.cardTitle}>Dates and notes</h2>
            <div className={f.grid2}>
              <Field id="q-issue" label="Date"><input id="q-issue" type="date" value={q.issueDate} onChange={(e) => set({ issueDate: e.target.value })} className={f.input} /></Field>
              <Field id="q-valid" label="Valid until"><input id="q-valid" type="date" value={q.validUntil} onChange={(e) => set({ validUntil: e.target.value })} className={f.input} /></Field>
              <Field id="q-notes" label="Notes" className="sm:col-span-2" hint="Scope, timeline, payment terms…">
                <textarea id="q-notes" rows={3} value={q.notes} onChange={(e) => set({ notes: e.target.value })} className={f.textarea} />
              </Field>
            </div>
          </section>

          <section className={f.card} aria-label="Look">
            <AccentPicker id="q-accent" value={q.brandColor || ""} profileColor={profile?.brandColor || ""} onChange={(c) => set({ brandColor: c })} />
          </section>
        </div>

        <div className={f.paperColumn}>
          <p className={f.paperCaption}>Preview</p>
          <InvoicePaper data={paper} kind="quote" live />
        </div>
      </div>
    </div>
  );
}
