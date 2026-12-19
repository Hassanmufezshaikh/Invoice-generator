"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Pencil, Trash2, UserPlus } from "lucide-react";
import { formatMoney } from "@/lib/format";
import { pw, usePaperList } from "@/lib/paperwork";
import { useToast } from "@/components/fx/Toaster";
import UpgradeCard from "@/components/UpgradeCard";
import { AmountRows, Field, ListShell, PageHeader, sumAmounts, toAmounts } from "@/components/paperwork/common";
import { createInvoiceStyles as f, getPaidStyles as g, invoicePreviewStyles as ps } from "@/assets/dummyStyles";

const BLANK = {
  name: "",
  employeeCode: "",
  designation: "",
  department: "",
  email: "",
  pan: "",
  uan: "",
  dateOfJoining: "",
  bankName: "",
  accountLast4: "",
  earnings: [
    { label: "Basic", amount: "" },
    { label: "HRA", amount: "" },
  ],
  deductions: [],
  active: true,
};

const asForm = (e) => ({
  ...BLANK,
  ...e,
  earnings: (e.earnings || []).map((x) => ({ ...x, amount: String(x.amount) })),
  deductions: (e.deductions || []).map((x) => ({ ...x, amount: String(x.amount) })),
});

// Saved employees with their usual monthly pay, used to fill salary slips.
export default function Employees() {
  const toast = useToast();
  const { loading, error, items, reload } = usePaperList("employees");
  const [editing, setEditing] = useState(null); // form state, or null
  const [saving, setSaving] = useState(false);
  const [needsUpgrade, setNeedsUpgrade] = useState(false);
  const set = (patch) => setEditing((e) => ({ ...e, ...patch }));

  async function save() {
    if (!editing.name.trim()) {
      toast({ message: "Enter the employee's name.", tone: "error" });
      return;
    }
    setSaving(true);
    const body = { ...editing, earnings: toAmounts(editing.earnings), deductions: toAmounts(editing.deductions) };
    delete body._id;
    const r = await pw.save("employees", editing._id, body);
    setSaving(false);
    if (r.needsUpgrade) {
      setNeedsUpgrade(true);
      setEditing(null);
      return;
    }
    if (!r.ok) {
      toast({ message: r.message || "Couldn't save.", tone: "error" });
      return;
    }
    toast({ message: `${r.data.name} saved.`, tone: "success" });
    setEditing(null);
    reload();
  }

  async function remove(emp) {
    if (!window.confirm(`Delete ${emp.name}? Their salary slips are kept.`)) return;
    const r = await pw.remove("employees", emp._id);
    if (r.ok) reload();
    else toast({ message: "Couldn't delete. Try again.", tone: "error" });
  }

  return (
    <div className="max-w-[980px]">
      <PageHeader title="Employees" subtitle="Save each person's details and usual monthly pay once. Salary slips fill in from here." back={{ href: "/app/salary-slips", label: "Salary slips" }}>
        {!editing && (
          <button type="button" onClick={() => setEditing({ ...BLANK })} className={ps.primaryButton}>
            <UserPlus className="w-4 h-4" aria-hidden="true" /> Add employee
          </button>
        )}
      </PageHeader>

      {needsUpgrade && (
        <div className="paper p-5 mb-6">
          <p className="m-0 font-bold">Free accounts can save 2 employees.</p>
          <p className={g.note}>Pro (₹399/month) adds unlimited employees and slips for everyone in one click. It&apos;s coming soon.</p>
          <UpgradeCard status="waitlist" feature="pro" source="employees" compact />
        </div>
      )}

      {editing && (
        <section className={`${f.card} mb-6`} aria-labelledby="emp-form">
          <h2 id="emp-form" className={f.cardTitle}>{editing._id ? `Edit ${editing.name}` : "New employee"}</h2>
          <div className={f.grid3}>
            <Field id="e-name" label="Name"><input id="e-name" value={editing.name} onChange={(e) => set({ name: e.target.value })} className={f.input} /></Field>
            <Field id="e-code" label="Employee ID"><input id="e-code" value={editing.employeeCode} onChange={(e) => set({ employeeCode: e.target.value })} className={f.input} /></Field>
            <Field id="e-doj" label="Date of joining"><input id="e-doj" type="date" value={editing.dateOfJoining} onChange={(e) => set({ dateOfJoining: e.target.value })} className={f.input} /></Field>
            <Field id="e-desig" label="Designation"><input id="e-desig" value={editing.designation} onChange={(e) => set({ designation: e.target.value })} className={f.input} /></Field>
            <Field id="e-dept" label="Department"><input id="e-dept" value={editing.department} onChange={(e) => set({ department: e.target.value })} className={f.input} /></Field>
            <Field id="e-email" label="Email"><input id="e-email" type="email" value={editing.email} onChange={(e) => set({ email: e.target.value })} className={f.input} /></Field>
            <Field id="e-pan" label="PAN"><input id="e-pan" maxLength={10} value={editing.pan} onChange={(e) => set({ pan: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") })} className={f.input} /></Field>
            <Field id="e-uan" label="UAN (PF)"><input id="e-uan" inputMode="numeric" maxLength={12} value={editing.uan} onChange={(e) => set({ uan: e.target.value.replace(/\D/g, "") })} className={f.input} /></Field>
            <Field id="e-bank" label="Bank"><input id="e-bank" value={editing.bankName} onChange={(e) => set({ bankName: e.target.value })} className={f.input} /></Field>
            <Field id="e-acct" label="Account, last 4 digits" hint="Only the last 4 digits are stored.">
              <input id="e-acct" inputMode="numeric" maxLength={4} value={editing.accountLast4} onChange={(e) => set({ accountLast4: e.target.value.replace(/\D/g, "").slice(-4) })} className={f.input} />
            </Field>
          </div>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <AmountRows title="Monthly earnings" rows={editing.earnings} onChange={(earnings) => set({ earnings })} addLabel="Add an earning" />
            <AmountRows title="Monthly deductions" rows={editing.deductions} onChange={(deductions) => set({ deductions })} addLabel="Add a deduction" />
          </div>
          <p className={g.note}>
            Enter PF, ESI, professional tax and TDS yourself: the app doesn&apos;t work them out. Net pay:{" "}
            <b className="tabular">{formatMoney(sumAmounts(editing.earnings) - sumAmounts(editing.deductions), "INR")}</b>
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" onClick={save} disabled={saving} className={f.primaryButton}>{saving ? "Saving…" : "Save employee"}</button>
            <button type="button" onClick={() => setEditing(null)} className={f.secondaryButton}>Cancel</button>
          </div>
        </section>
      )}

      <ListShell loading={loading} error={error} empty={<p className="m-0">No employees yet. Add the first one.</p>}>
        {items.map((e) => (
          <div key={e._id} className={g.row}>
            <div className="min-w-0">
              <p className={g.rowTitle}>{e.name}</p>
              <p className={g.rowSub}>{[e.designation, e.employeeCode].filter(Boolean).join(" · ") || "—"}</p>
            </div>
            <p className="m-0 text-sm tabular">
              Net {formatMoney(sumAmounts(e.earnings) - sumAmounts(e.deductions), "INR")} / month
            </p>
            <Link href={`/app/salary-slips/new?employee=${e._id}`} className={g.textLink}>New slip</Link>
            <div className="flex gap-1">
              <button type="button" onClick={() => setEditing(asForm(e))} className={f.removeButton} aria-label={`Edit ${e.name}`}>
                <Pencil className="w-4 h-4" aria-hidden="true" />
              </button>
              <button type="button" onClick={() => remove(e)} className={f.removeButton} aria-label={`Delete ${e.name}`}>
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}
      </ListShell>
    </div>
  );
}
