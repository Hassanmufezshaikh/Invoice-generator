"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Printer, Trash2 } from "lucide-react";
import { useBusinessProfile } from "@/lib/invoice";
import { currentMonth, daysInMonth, pw, usePaperDoc, usePaperList } from "@/lib/paperwork";
import { useToast } from "@/components/fx/Toaster";
import SalarySlipSheet from "@/components/paperwork/SalarySlipSheet";
import { AmountRows, Field, Missing, PageHeader, toAmounts } from "@/components/paperwork/common";
import { createInvoiceStyles as f, getPaidStyles as g } from "@/assets/dummyStyles";

const asRows = (list) => (list || []).map((x) => ({ label: x.label, amount: String(x.amount) }));

function fromEmployee(emp, month) {
  return {
    employeeId: emp?._id || "",
    month,
    paidDays: String(daysInMonth(month)),
    lopDays: "0",
    earnings: asRows(emp?.earnings),
    deductions: asRows(emp?.deductions),
    notes: "",
  };
}

// Make or edit one salary slip, with the payslip beside the form.
export default function SalarySlipEditor() {
  const { id } = useParams() || {};
  const search = useSearchParams();
  const router = useRouter();
  const toast = useToast();
  const { profile } = useBusinessProfile();
  const { status, doc } = usePaperDoc("salary-slips", id || null);
  const staff = usePaperList("employees");
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);

  if (status === "loading" || staff.loading) return <div className="paper h-[600px] animate-pulse" aria-busy="true" />;
  if (status === "missing") return <Missing what="Salary slip" href="/app/salary-slips" label="Back to salary slips" />;

  const queryMonth = /^\d{4}-\d{2}$/.test(search?.get("month") || "") ? search.get("month") : currentMonth();
  const queryEmp = staff.items.find((e) => e._id === search?.get("employee")) || (staff.items.length === 1 ? staff.items[0] : null);
  const s = draft ?? (doc
    ? { ...doc, paidDays: String(doc.paidDays), lopDays: String(doc.lopDays), earnings: asRows(doc.earnings), deductions: asRows(doc.deductions) }
    : fromEmployee(queryEmp, queryMonth));
  const set = (patch) => setDraft({ ...s, ...patch });
  const picked = staff.items.find((e) => e._id === s.employeeId);
  const employee = doc && doc.employeeId === s.employeeId ? doc.employee : picked || {};
  const preview = { ...s, earnings: toAmounts(s.earnings), deductions: toAmounts(s.deductions), paidDays: Number(s.paidDays) || 0, lopDays: Number(s.lopDays) || 0 };

  if (!staff.items.length && !doc) {
    return (
      <div className="paper max-w-[560px] p-8">
        <h1 className="m-0 font-display font-bold text-2xl">Add an employee first</h1>
        <p className="m-0 mt-2 text-ink-soft">A slip needs an employee with their details and usual pay.</p>
        <Link href="/app/employees" className={`${f.primaryButton} mt-4`}>Add employees</Link>
      </div>
    );
  }

  async function save() {
    if (!s.employeeId) {
      toast({ message: "Pick an employee.", tone: "error" });
      return;
    }
    setSaving(true);
    const r = await pw.save("salary-slips", doc?.slipNumber, {
      employeeId: s.employeeId,
      month: s.month,
      paidDays: Number(s.paidDays) || 0,
      lopDays: Number(s.lopDays) || 0,
      earnings: preview.earnings,
      deductions: preview.deductions,
      notes: s.notes,
    });
    setSaving(false);
    if (!r.ok) {
      toast({ message: r.status === 409 ? "This employee already has a slip for that month." : r.message || "Couldn't save the slip.", tone: "error" });
      return;
    }
    toast({ message: "Salary slip saved.", tone: "success" });
    setDraft(null);
    if (!doc) router.push(`/app/salary-slips/${encodeURIComponent(r.data.slipNumber)}`);
  }

  async function remove() {
    if (!window.confirm("Delete this salary slip? This can't be undone.")) return;
    const r = await pw.remove("salary-slips", doc.slipNumber);
    if (r.ok) router.push("/app/salary-slips");
    else toast({ message: "Couldn't delete it. Try again.", tone: "error" });
  }

  return (
    <div>
      <PageHeader title={doc ? `Salary slip ${doc.slipNumber}` : "New salary slip"} back={{ href: "/app/salary-slips", label: "Salary slips" }}>
        <button type="button" onClick={save} disabled={saving} className={f.primaryButton}>{saving ? "Saving…" : "Save slip"}</button>
        <button type="button" onClick={() => window.print()} className={f.secondaryButton}>
          <Printer className="w-4 h-4" aria-hidden="true" /> Print or save as PDF
        </button>
      </PageHeader>

      <div className={f.layout}>
        <div className="no-print grid gap-6 min-w-0">
          <section className={f.card} aria-labelledby="ss-who">
            <h2 id="ss-who" className={f.cardTitle}>Who and when</h2>
            <div className={f.grid2}>
              <Field id="ss-emp" label="Employee">
                <select
                  id="ss-emp"
                  value={s.employeeId}
                  onChange={(e) => {
                    const emp = staff.items.find((x) => x._id === e.target.value);
                    setDraft(doc ? { ...s, employeeId: e.target.value } : { ...fromEmployee(emp, s.month), notes: s.notes });
                  }}
                  className={f.input}
                >
                  <option value="">Pick an employee</option>
                  {staff.items.map((e) => <option key={e._id} value={e._id}>{e.name}</option>)}
                </select>
              </Field>
              <Field id="ss-month" label="Month">
                <input id="ss-month" type="month" value={s.month} onChange={(e) => set({ month: e.target.value, paidDays: String(daysInMonth(e.target.value)) })} className={f.input} />
              </Field>
              <Field id="ss-paid" label="Paid days"><input id="ss-paid" inputMode="numeric" value={s.paidDays} onChange={(e) => /^\d{0,2}$/.test(e.target.value) && set({ paidDays: e.target.value })} className={f.input} /></Field>
              <Field id="ss-lop" label="Loss of pay days"><input id="ss-lop" inputMode="numeric" value={s.lopDays} onChange={(e) => /^\d{0,2}$/.test(e.target.value) && set({ lopDays: e.target.value })} className={f.input} /></Field>
            </div>
          </section>
          <section className={f.card} aria-label="Pay">
            <div className="grid gap-6">
              <AmountRows title="Earnings" rows={s.earnings} onChange={(earnings) => set({ earnings })} addLabel="Add an earning" />
              <AmountRows title="Deductions" rows={s.deductions} onChange={(deductions) => set({ deductions })} addLabel="Add a deduction" />
            </div>
            <p className={g.note}>The app doesn&apos;t work out PF, ESI, professional tax or TDS: enter the amounts you deduct.</p>
            <Field id="ss-notes" label="Note (optional)" className="mt-4">
              <input id="ss-notes" value={s.notes} onChange={(e) => set({ notes: e.target.value })} className={f.input} />
            </Field>
          </section>
          {doc && (
            <button type="button" onClick={remove} className="inline-flex items-center gap-2 font-bold text-stamp-late-ink hover:underline justify-self-start">
              <Trash2 className="w-4 h-4" aria-hidden="true" /> Delete this slip
            </button>
          )}
        </div>

        <div className={f.paperColumn}>
          <p className={`${f.paperCaption} no-print`}>Preview</p>
          <div id="print-area">
            <SalarySlipSheet slip={{ ...preview, slipNumber: doc?.slipNumber }} employee={employee} profile={profile} />
          </div>
        </div>
      </div>
    </div>
  );
}
