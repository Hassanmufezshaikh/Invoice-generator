"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowRightLeft, Pencil, Printer, Trash2 } from "lucide-react";
import { paperData, useBusinessProfile } from "@/lib/invoice";
import { pw, usePaperDoc } from "@/lib/paperwork";
import { useToast } from "@/components/fx/Toaster";
import InvoicePaper from "@/components/paper/InvoicePaper";
import { Missing, PageHeader, StatusPill } from "@/components/paperwork/common";
import { getPaidStyles as g, invoicePreviewStyles as ps } from "@/assets/dummyStyles";

const STATUSES = [
  ["draft", "Draft"],
  ["sent", "Sent"],
  ["accepted", "Accepted"],
  ["declined", "Declined"],
];

export default function QuoteView() {
  const { id } = useParams() || {};
  const router = useRouter();
  const toast = useToast();
  const { profile } = useBusinessProfile();
  const loaded = usePaperDoc("quotes", id);
  const [override, setOverride] = useState(null); // the quote after a change on this page
  const [busy, setBusy] = useState("");

  if (loaded.status === "loading") return <div className="paper h-[700px] animate-pulse" aria-busy="true" />;
  if (loaded.status === "missing") return <Missing what="Quotation" href="/app/quotes" label="Back to quotations" />;

  const quote = override || loaded.doc;
  const data = paperData({ ...quote, invoiceNumber: quote.quoteNumber, dueDate: quote.validUntil, status: "" }, profile);
  const editPath = `/app/quotes/${encodeURIComponent(quote.quoteNumber)}/edit`;

  async function setStatus(status) {
    setBusy(status);
    const r = await pw.save("quotes", quote.quoteNumber, { status });
    setBusy("");
    if (r.ok) setOverride(r.data);
    else toast({ message: r.message || "Couldn't update the status.", tone: "error" });
  }

  async function convert() {
    setBusy("convert");
    const r = await pw.post(`quotes/${encodeURIComponent(quote.quoteNumber)}/convert`);
    setBusy("");
    if (!r.ok) {
      toast({ message: r.message || "Couldn't make the invoice.", tone: "error" });
      return;
    }
    toast({ message: `Invoice ${r.data.invoiceNumber} created as a draft. Check it and send it.`, tone: "success" });
    router.push(`/app/invoices/${encodeURIComponent(r.data.invoiceNumber)}/edit`);
  }

  async function remove() {
    if (!window.confirm(`Delete quotation ${quote.quoteNumber}? This can't be undone.`)) return;
    const r = await pw.remove("quotes", quote.quoteNumber);
    if (r.ok) router.push("/app/quotes");
    else toast({ message: "Couldn't delete it. Try again.", tone: "error" });
  }

  return (
    <div className="max-w-[1180px]">
      <PageHeader title={quote.quoteNumber} subtitle={quote.client?.name ? `For ${quote.client.name}` : undefined} back={{ href: "/app/quotes", label: "Quotations" }}>
        {quote.status !== "converted" && (
          <Link href={editPath} className={ps.secondaryButton}>
            <Pencil className="w-4 h-4" aria-hidden="true" /> Edit
          </Link>
        )}
        <button type="button" onClick={() => window.print()} className={ps.secondaryButton}>
          <Printer className="w-4 h-4" aria-hidden="true" /> Print or save as PDF
        </button>
      </PageHeader>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_300px] items-start">
        <div id="print-area" className={ps.a4}>
          <InvoicePaper data={data} kind="quote" />
        </div>

        <aside className="no-print grid gap-6 items-start">
          <section className={ps.panel} aria-labelledby="q-status">
            <div className="flex items-center justify-between gap-2">
              <h2 id="q-status" className={ps.panelTitle}>Status</h2>
              <StatusPill status={quote.status} />
            </div>
            {quote.status === "converted" ? (
              <p className={g.note}>
                Invoiced as{" "}
                <Link href={`/app/invoices/${encodeURIComponent(quote.invoiceNumber)}`} className={g.textLink}>{quote.invoiceNumber}</Link>.
              </p>
            ) : (
              <>
                <div className={`${ps.segmented} mt-3 flex-wrap`} role="group" aria-label="Quotation status">
                  {STATUSES.map(([key, label]) => (
                    <button key={key} type="button" aria-pressed={quote.status === key} disabled={Boolean(busy)} onClick={() => setStatus(key)} className={`${ps.segment} ${quote.status === key ? ps.segmentOn : ps.segmentOff}`}>
                      {label}
                    </button>
                  ))}
                </div>
                <button type="button" onClick={convert} disabled={Boolean(busy)} className={`${ps.primaryButton} w-full mt-4`}>
                  <ArrowRightLeft className="w-4 h-4" aria-hidden="true" /> {busy === "convert" ? "Making the invoice…" : "Turn into an invoice"}
                </button>
                <p className={g.note}>Makes a draft invoice with the same client, items and tax.</p>
              </>
            )}
          </section>
          <button type="button" onClick={remove} className="inline-flex items-center gap-2 font-bold text-stamp-late-ink hover:underline justify-self-start">
            <Trash2 className="w-4 h-4" aria-hidden="true" /> Delete quotation
          </button>
        </aside>
      </div>
    </div>
  );
}
