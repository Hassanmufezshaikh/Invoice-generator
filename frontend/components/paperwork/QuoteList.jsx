"use client";

import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { formatDate, formatMoney } from "@/lib/format";
import { usePaperList } from "@/lib/paperwork";
import { ListShell, PageHeader, StatusPill } from "@/components/paperwork/common";
import { getPaidStyles as g, invoicePreviewStyles as ps } from "@/assets/dummyStyles";

export default function QuoteList() {
  const { loading, error, items } = usePaperList("quotes");
  return (
    <div>
      <PageHeader title="Quotations" subtitle="Send a price before the work starts. When the client says yes, turn it into an invoice in one click.">
        <Link href="/app/quotes/new" className={ps.primaryButton}>
          <Plus className="w-4 h-4" aria-hidden="true" /> New quotation
        </Link>
      </PageHeader>
      <ListShell loading={loading} error={error} empty={<p className="m-0">No quotations yet. Make your first one.</p>}>
        {items.map((q) => (
          <div key={q._id} className={g.row}>
            <div className="min-w-0">
              <p className={g.rowTitle}>{q.client?.name || "No client name"}</p>
              <p className={g.rowSub}>
                {q.quoteNumber} · {formatDate(q.issueDate)}
                {q.validUntil ? ` · valid until ${formatDate(q.validUntil)}` : ""}
              </p>
            </div>
            <div><StatusPill status={q.status} /></div>
            <p className="m-0 font-bold tabular">{formatMoney(q.total, q.currency)}</p>
            <Link href={`/app/quotes/${encodeURIComponent(q.quoteNumber)}`} className={g.textLink}>
              Open <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        ))}
      </ListShell>
    </div>
  );
}
