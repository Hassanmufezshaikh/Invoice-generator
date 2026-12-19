"use client";

import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { formatMoney } from "@/lib/format";
import { addMonths, monthLabel, usePaperList } from "@/lib/paperwork";
import { ListShell, PageHeader } from "@/components/paperwork/common";
import { getPaidStyles as g, invoicePreviewStyles as ps } from "@/assets/dummyStyles";

export default function RentReceiptList() {
  const { loading, error, items } = usePaperList("rent-receipts");
  return (
    <div>
      <PageHeader title="Rent receipts" subtitle="Monthly rent receipts for an HRA claim, with the landlord's details and signature. Up to 12 months at a time.">
        <Link href="/app/rent-receipts/new" className={ps.primaryButton}>
          <Plus className="w-4 h-4" aria-hidden="true" /> New receipts
        </Link>
      </PageHeader>
      <ListShell loading={loading} error={error} empty={<p className="m-0">No rent receipts yet.</p>}>
        {items.map((r) => (
          <div key={r._id} className={g.row}>
            <div className="min-w-0">
              <p className={g.rowTitle}>{r.tenantName}</p>
              <p className={g.rowSub}>{r.propertyAddress}</p>
            </div>
            <p className="m-0 text-sm">
              {monthLabel(r.startMonth)}
              {r.months > 1 ? ` to ${monthLabel(addMonths(r.startMonth, r.months - 1))}` : ""}
            </p>
            <p className="m-0 font-bold tabular">{formatMoney(r.monthlyRent, "INR")} / month</p>
            <Link href={`/app/rent-receipts/${encodeURIComponent(r.receiptNumber)}`} className={g.textLink}>
              Open <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        ))}
      </ListShell>
    </div>
  );
}
