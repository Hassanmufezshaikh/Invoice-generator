"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Plus, Users } from "lucide-react";
import { formatMoney } from "@/lib/format";
import { currentMonth, monthLabel, pw, usePaperList } from "@/lib/paperwork";
import { useToast } from "@/components/fx/Toaster";
import UpgradeCard from "@/components/UpgradeCard";
import { ListShell, PageHeader } from "@/components/paperwork/common";
import { createInvoiceStyles as f, getPaidStyles as g, invoicePreviewStyles as ps } from "@/assets/dummyStyles";

export default function SalarySlipList() {
  const toast = useToast();
  const [month, setMonth] = useState(currentMonth());
  const { loading, error, items, reload } = usePaperList("salary-slips", month ? `month=${month}` : "");
  const staff = usePaperList("employees");
  const [batching, setBatching] = useState(false);
  const [needsUpgrade, setNeedsUpgrade] = useState(false);

  async function batch() {
    setBatching(true);
    const r = await pw.post("salary-slips/batch", { month });
    setBatching(false);
    if (r.needsUpgrade) {
      setNeedsUpgrade(true);
      return;
    }
    if (!r.ok) {
      toast({ message: r.message || "Couldn't make the slips.", tone: "error" });
      return;
    }
    toast({
      message: r.data.created ? `Made ${r.data.created} slip${r.data.created > 1 ? "s" : ""} for ${monthLabel(month)}.` : "Everyone already has a slip for this month.",
      tone: "success",
    });
    reload();
  }

  return (
    <div className="max-w-[1000px]">
      <PageHeader title="Salary slips" subtitle="Payslips with your logo, signature and stamp, from each employee's saved pay.">
        <Link href="/app/employees" className={ps.secondaryButton}>
          <Users className="w-4 h-4" aria-hidden="true" /> Employees{staff.loading ? "" : ` (${staff.items.length})`}
        </Link>
        <Link href={`/app/salary-slips/new?month=${month}`} className={ps.primaryButton}>
          <Plus className="w-4 h-4" aria-hidden="true" /> New slip
        </Link>
      </PageHeader>

      <div className="mb-4 flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="ss-month" className={f.label}>Month</label>
          <input id="ss-month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} className={f.input} />
        </div>
        {staff.items.length > 0 && (
          <button type="button" onClick={batch} disabled={batching || !month} className={f.secondaryButton}>
            {batching ? "Making slips…" : `Make slips for everyone (${monthLabel(month)})`}
          </button>
        )}
      </div>

      {needsUpgrade && (
        <div className="paper p-5 mb-6">
          <p className="m-0 font-bold">Slips for everyone in one click is part of Pro.</p>
          <p className={g.note}>On Free, make each slip from the employee list. Pro (₹399/month) is coming soon.</p>
          <UpgradeCard status="waitlist" feature="pro" source="salary_batch" compact />
        </div>
      )}

      {!staff.loading && staff.items.length === 0 ? (
        <div className={g.empty}>
          <p className="m-0">Add your employees first, with their usual monthly pay.</p>
          <Link href="/app/employees" className={`${ps.primaryButton} mt-4`}>Add employees</Link>
        </div>
      ) : (
        <ListShell loading={loading} error={error} empty={<p className="m-0">No slips for {monthLabel(month)} yet.</p>}>
          {items.map((s) => (
            <div key={s._id} className={g.row}>
              <div className="min-w-0">
                <p className={g.rowTitle}>{s.employee?.name}</p>
                <p className={g.rowSub}>{[s.employee?.designation, s.slipNumber].filter(Boolean).join(" · ")}</p>
              </div>
              <p className="m-0 text-sm">{monthLabel(s.month)}</p>
              <p className="m-0 font-bold tabular">{formatMoney(s.netPay, "INR")}</p>
              <Link href={`/app/salary-slips/${encodeURIComponent(s.slipNumber)}`} className={g.textLink}>
                Open <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          ))}
        </ListShell>
      )}
    </div>
  );
}
