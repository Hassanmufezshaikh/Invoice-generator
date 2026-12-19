"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Printer, Trash2, Upload } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { addMonths, currentMonth, monthLabel, pw, usePaperDoc } from "@/lib/paperwork";
import { useToast } from "@/components/fx/Toaster";
import RentReceiptSheet from "@/components/paperwork/RentReceiptSheet";
import { Field, Missing, PageHeader } from "@/components/paperwork/common";
import { createInvoiceStyles as f, getPaidStyles as g } from "@/assets/dummyStyles";

const MAX_SIGNATURE_BYTES = 250 * 1024;
const MODES = [
  ["upi", "UPI"],
  ["bank", "Bank transfer"],
  ["cheque", "Cheque"],
  ["cash", "Cash"],
];

function blank() {
  return {
    tenantName: "",
    landlordName: "",
    landlordPan: "",
    landlordAddress: "",
    propertyAddress: "",
    monthlyRent: "",
    startMonth: currentMonth(),
    months: 1,
    paymentMode: "upi",
    paymentDay: 5,
    signatureDataUrl: null,
    notes: "",
  };
}

// Rent receipts for 1 to 12 months, printed one after another.
// mode="public": the free page, nothing is saved. mode="app": saved sets.
export default function RentReceiptForm({ mode = "app" }) {
  const isApp = mode === "app";
  const { id } = useParams() || {};
  const router = useRouter();
  const toast = useToast();
  const { isSignedIn } = useAuth();
  const { status, doc } = usePaperDoc("rent-receipts", isApp ? id || null : null);
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);

  if (status === "loading") return <div className="paper h-[600px] animate-pulse" aria-busy="true" />;
  if (status === "missing") return <Missing what="Rent receipts" href="/app/rent-receipts" label="Back to rent receipts" />;

  const r = draft ?? (doc ? { ...doc, monthlyRent: String(doc.monthlyRent) } : blank());
  const set = (patch) => setDraft({ ...r, ...patch });
  const months = Array.from({ length: Math.min(Math.max(Number(r.months) || 1, 1), 12) }, (_, i) => addMonths(r.startMonth, i));
  const rent = Number(r.monthlyRent) || 0;

  function pickSignature(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
      toast({ message: "Use a PNG, JPG or WEBP image of the signature.", tone: "error" });
      return;
    }
    if (file.size > MAX_SIGNATURE_BYTES) {
      toast({ message: "That image is too big. Keep it under 250 KB.", tone: "error" });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => set({ signatureDataUrl: String(reader.result) });
    reader.readAsDataURL(file);
  }

  function check() {
    if (!r.tenantName.trim() || !r.landlordName.trim() || !r.propertyAddress.trim() || !rent || !r.startMonth) {
      toast({ message: "Fill in the tenant, landlord, property, rent and first month.", tone: "error" });
      return false;
    }
    return true;
  }

  async function save() {
    if (!check()) return;
    setSaving(true);
    const body = { ...r, monthlyRent: rent, months: months.length };
    delete body._id;
    const res = await pw.save("rent-receipts", doc?.receiptNumber, body);
    setSaving(false);
    if (!res.ok) {
      toast({ message: res.message || "Couldn't save the receipts.", tone: "error" });
      return;
    }
    toast({ message: "Rent receipts saved.", tone: "success" });
    setDraft(null);
    if (!doc) router.push(`/app/rent-receipts/${encodeURIComponent(res.data.receiptNumber)}`);
  }

  async function remove() {
    if (!window.confirm("Delete these rent receipts? This can't be undone.")) return;
    const res = await pw.remove("rent-receipts", doc.receiptNumber);
    if (res.ok) router.push("/app/rent-receipts");
    else toast({ message: "Couldn't delete them. Try again.", tone: "error" });
  }

  const form = (
    <div className="grid gap-6 min-w-0">
      <section className={f.card} aria-labelledby="rr-who">
        <h2 id="rr-who" className={f.cardTitle}>Tenant and landlord</h2>
        <div className={f.grid2}>
          <Field id="rr-tenant" label="Tenant's name"><input id="rr-tenant" value={r.tenantName} onChange={(e) => set({ tenantName: e.target.value })} className={f.input} /></Field>
          <Field id="rr-landlord" label="Landlord's name"><input id="rr-landlord" value={r.landlordName} onChange={(e) => set({ landlordName: e.target.value })} className={f.input} /></Field>
          <Field id="rr-pan" label="Landlord's PAN" hint="Employers usually need it when rent is over ₹1 lakh a year.">
            <input id="rr-pan" value={r.landlordPan} maxLength={10} onChange={(e) => set({ landlordPan: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") })} className={f.input} />
          </Field>
          <Field id="rr-laddr" label="Landlord's address"><textarea id="rr-laddr" rows={2} value={r.landlordAddress} onChange={(e) => set({ landlordAddress: e.target.value })} className={f.textarea} /></Field>
          <Field id="rr-prop" label="Address of the rented property" className="sm:col-span-2">
            <textarea id="rr-prop" rows={2} value={r.propertyAddress} onChange={(e) => set({ propertyAddress: e.target.value })} className={f.textarea} />
          </Field>
        </div>
      </section>

      <section className={f.card} aria-labelledby="rr-rent">
        <h2 id="rr-rent" className={f.cardTitle}>Rent</h2>
        <div className={f.grid2}>
          <Field id="rr-amount" label="Monthly rent">
            <div className={f.priceWrap}>
              <span className={f.pricePrefix} aria-hidden="true">₹</span>
              <input id="rr-amount" inputMode="decimal" value={r.monthlyRent} onChange={(e) => /^\d*\.?\d{0,2}$/.test(e.target.value) && set({ monthlyRent: e.target.value })} className={f.priceInput} />
            </div>
          </Field>
          <Field id="rr-mode" label="Paid by">
            <select id="rr-mode" value={r.paymentMode} onChange={(e) => set({ paymentMode: e.target.value })} className={f.input}>
              {MODES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
          <Field id="rr-start" label="First month"><input id="rr-start" type="month" value={r.startMonth} onChange={(e) => set({ startMonth: e.target.value })} className={f.input} /></Field>
          <Field id="rr-count" label="Number of months" hint={months.length > 1 ? `${monthLabel(months[0])} to ${monthLabel(months[months.length - 1])}` : undefined}>
            <select id="rr-count" value={months.length} onChange={(e) => set({ months: Number(e.target.value) })} className={f.input}>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </Field>
          <Field id="rr-day" label="Paid on day of the month">
            <input id="rr-day" type="number" min={1} max={28} value={r.paymentDay} onChange={(e) => set({ paymentDay: Math.min(Math.max(Number(e.target.value) || 1, 1), 28) })} className={f.input} />
          </Field>
          <Field id="rr-notes" label="Note (optional)"><input id="rr-notes" value={r.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="e.g. Includes maintenance" className={f.input} /></Field>
        </div>
      </section>

      <section className={f.card} aria-labelledby="rr-sign">
        <h2 id="rr-sign" className={f.cardTitle}>Landlord&apos;s signature</h2>
        <p className={g.note}>
          Upload a photo of the landlord&apos;s signature, or leave it blank and have the landlord sign the printout.
          {!isApp && " It stays in your browser; nothing is uploaded."}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <label className={`${f.secondaryButton} cursor-pointer`}>
            <Upload className="w-4 h-4" aria-hidden="true" /> {r.signatureDataUrl ? "Change image" : "Upload image"}
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={pickSignature} className="sr-only" />
          </label>
          {r.signatureDataUrl && (
            <button type="button" onClick={() => set({ signatureDataUrl: null })} className={f.smallButton}>Remove</button>
          )}
        </div>
      </section>
    </div>
  );

  const actions = (
    <>
      {isApp && (
        <button type="button" onClick={save} disabled={saving} className={f.primaryButton}>
          {saving ? "Saving…" : doc ? "Save changes" : "Save receipts"}
        </button>
      )}
      <button type="button" onClick={() => check() && window.print()} className={isApp ? f.secondaryButton : f.primaryButton}>
        <Printer className="w-4 h-4" aria-hidden="true" /> Print or save as PDF
      </button>
    </>
  );

  return (
    <div>
      {isApp ? (
        <PageHeader
          title={doc ? `Rent receipts ${doc.receiptNumber}` : "New rent receipts"}
          subtitle={doc ? `${doc.tenantName} · ${monthLabel(doc.startMonth)}${doc.months > 1 ? ` + ${doc.months - 1} more` : ""}` : undefined}
          back={{ href: "/app/rent-receipts", label: "Rent receipts" }}
        >
          {actions}
        </PageHeader>
      ) : (
        <div className="no-print flex flex-wrap gap-3 mb-6">{actions}</div>
      )}

      <div className={f.layout}>
        <div className="no-print">{form}</div>
        <div className={f.paperColumn}>
          <p className={`${f.paperCaption} no-print`}>
            Preview: {months.length} receipt{months.length > 1 ? "s" : ""}
          </p>
          <div id="print-area" className="grid gap-4">
            {months.map((m, i) => <RentReceiptSheet key={m} r={r} month={m} index={i} />)}
          </div>
          {!isApp && (
            <p className={`${g.note} no-print`}>
              {isSignedIn ? (
                <>Want to keep them? <Link href="/app/rent-receipts/new" className={g.textLink}>Save receipts in your account</Link>.</>
              ) : (
                <>Make receipts every year? <Link href="/signup" className={g.textLink}>Create a free account</Link> to save them.</>
              )}
            </p>
          )}
          {isApp && doc && (
            <button type="button" onClick={remove} className="no-print mt-4 inline-flex items-center gap-2 font-bold text-stamp-late-ink hover:underline">
              <Trash2 className="w-4 h-4" aria-hidden="true" /> Delete these receipts
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
