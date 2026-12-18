"use client";

import React, { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Pencil, Printer, CheckCircle2, RotateCcw, Copy, Mail, ChevronDown } from "lucide-react";
import { API_BASE, apiFetch } from "@/lib/api";
import { getNavState, setNavState } from "@/lib/navState";
import { addDaysISO, daysFromToday, dueInfo, formatDate, formatMoney, todayISO } from "@/lib/format";
import { computeTotals, normalizeClient, paperData, useBusinessProfile } from "@/lib/invoice";
import { play } from "@/lib/sound";
import { useToast } from "@/components/fx/Toaster";
import { celebrateFirstPaid } from "@/components/fx/confetti";
import InvoicePaper from "@/components/paper/InvoicePaper";
import { invoicePreviewStyles as s } from "@/assets/dummyStyles";

function getStoredInvoices() {
  try {
    return JSON.parse(localStorage.getItem("invoices_v1") || "[]") || [];
  } catch {
    return [];
  }
}

const HISTORY_LABEL = {
  draft: "Saved as a draft",
  unpaid: "Marked unpaid, waiting for payment",
  paid: "Marked paid",
  overdue: "Marked overdue",
};

// A ready-to-send email in the person's own mail app. Tone: "new" | "friendly" | "firm".
function mailtoFor(tone, inv, data) {
  const { total } = computeTotals(data.items, data.taxPercent);
  const amount = formatMoney(total, data.currency);
  const num = data.invoiceNumber || "your invoice";
  const due = formatDate(data.dueDate);
  const first = (data.client.name || "").trim() || "there";
  const sender = data.signatureName || data.from.name || "";
  const late = -(daysFromToday(data.dueDate) ?? 0);
  const lines = data.items.map((it) => `- ${it.description || "Item"}: ${formatMoney(Number(it.qty || 0) * Number(it.unitPrice || 0), data.currency)}`).join("\n");

  let subject;
  let body;
  if (tone === "friendly") {
    subject = `Friendly reminder: invoice ${num}`;
    body = `Hi ${first},\n\nJust a friendly reminder that invoice ${num} for ${amount}${due ? ` ${late > 0 ? "was" : "is"} due on ${due}` : " is still open"}. If you've already paid, thank you, and please ignore this note.\n\nI've attached the invoice again in case it's handy.\n\nThanks,\n${sender}`;
  } else if (tone === "firm") {
    const by = formatDate(addDaysISO(todayISO(), 7));
    subject = `Overdue: invoice ${num} (${amount})`;
    body = `Hello ${first},\n\nInvoice ${num} for ${amount} ${late > 0 ? `is now ${late} day${late === 1 ? "" : "s"} overdue` : "is overdue"}. Please arrange payment by ${by}.\n\nIf there is a problem with the invoice, reply to this email and we'll sort it out.\n\nRegards,\n${sender}`;
  } else {
    subject = `Invoice ${num} from ${data.from.name || sender}`.trim();
    body = `Hi ${first},\n\nPlease find invoice ${num} for ${amount} attached${due ? `, due on ${due}` : ""}.\n\n${lines}\n\nThank you for your business.\n\n${sender}`;
  }
  const to = normalizeClient(inv.client).email || "";
  return `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export default function InvoicePreview() {
  const { id } = useParams() || {};
  const router = useRouter();
  const toast = useToast();
  const { profile } = useBusinessProfile();

  const [invoice, setInvoice] = useState(null);
  const [state, setState] = useState("loading"); // loading | ready | missing
  const [fromEditor, setFromEditor] = useState(false);
  const [stampKey, setStampKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [paperSize, setPaperSize] = useState("A4");
  const [mailOpen, setMailOpen] = useState(false);
  const paperRef = useRef(null);
  const mailRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const handoff = id ? getNavState(id) : null;
      if (handoff) {
        if (!cancelled) {
          setInvoice(handoff);
          setFromEditor(true);
          setState("ready");
        }
        return;
      }
      let data = null;
      try {
        const res = await apiFetch(`${API_BASE}/api/invoices/${encodeURIComponent(id)}`, { headers: { Accept: "application/json" } });
        if (res.ok) data = (await res.json().catch(() => null))?.data ?? null;
      } catch {
        data = null;
      }
      if (!data) data = getStoredInvoices().find((x) => x && (x.id === id || x._id === id || x.invoiceNumber === id)) || null;
      if (cancelled) return;
      setInvoice(data);
      setState(data ? "ready" : "missing");
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Tab title doubles as the PDF file name when printing.
  useEffect(() => {
    if (!invoice) return undefined;
    const prev = document.title;
    document.title = `Invoice-${String(invoice.invoiceNumber || invoice.id || "draft").replace(/[^\w\-_.() ]/g, "_")}`;
    return () => {
      document.title = prev;
    };
  }, [invoice]);

  // Close the email menu on outside click or Escape.
  useEffect(() => {
    if (!mailOpen) return undefined;
    const onDown = (e) => {
      if (!mailRef.current?.contains(e.target)) setMailOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setMailOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [mailOpen]);

  const saved = Boolean(invoice?._id) && !fromEditor;

  async function changeStatus(status, { undoable = true } = {}) {
    if (!invoice?._id || busy) return;
    const previous = invoice.status;
    setBusy(true);
    try {
      const res = await apiFetch(`${API_BASE}/api/invoices/${encodeURIComponent(invoice._id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error();
      const updated = (await res.json().catch(() => null))?.data;
      setInvoice((inv) => ({ ...inv, ...(updated || { status }) }));
      if (status === "paid" || status === "overdue") {
        setStampKey((k) => k + 1);
        play(status === "paid" ? "pop" : "thud");
      }
      if (status === "paid") {
        const r = paperRef.current?.getBoundingClientRect();
        celebrateFirstPaid(r ? { x: r.left + r.width * 0.75, y: r.bottom - 120 } : undefined);
      }
      if (undoable) {
        toast({
          message: status === "paid" ? `${invoice.invoiceNumber} marked paid. Nice!` : `${invoice.invoiceNumber} marked ${status}.`,
          tone: "success",
          action: { label: "Undo", onClick: () => changeStatus(previous, { undoable: false }) },
        });
      }
    } catch {
      toast({ message: "The status didn't change. Check your connection and try again.", tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  function billAgain() {
    const issue = todayISO();
    const termDays = (() => {
      const a = invoice.issueDate && new Date(invoice.issueDate);
      const b = invoice.dueDate && new Date(invoice.dueDate);
      const d = a && b ? Math.round((b - a) / 86400000) : 14;
      return Number.isFinite(d) && d > 0 ? d : 14;
    })();
    const copy = {
      client: normalizeClient(invoice.client),
      items: (invoice.items || []).map((it) => ({ description: it.description, qty: it.qty, unitPrice: it.unitPrice })),
      currency: invoice.currency,
      taxPercent: invoice.taxPercent,
      notes: invoice.notes || "",
      issueDate: issue,
      dueDate: addDaysISO(issue, termDays),
      status: "draft",
    };
    setNavState("new", copy);
    toast({ message: `Copied ${invoice.invoiceNumber} with fresh dates.`, tone: "info", duration: 3000 });
    router.push("/app/create-invoice");
  }

  function goToEdit() {
    setNavState(invoice.invoiceNumber || invoice._id || invoice.id, invoice);
    router.push(`/app/invoices/${encodeURIComponent(invoice.invoiceNumber || invoice._id || invoice.id)}/edit`);
  }

  if (state === "loading") {
    return <div className="paper max-w-[860px] mx-auto h-[720px] animate-pulse" aria-busy="true" />;
  }
  if (state === "missing" || !invoice) {
    return (
      <div className="paper max-w-[520px] mx-auto p-10 text-center">
        <h1 className="m-0 text-2xl font-bold">We couldn&apos;t find that invoice</h1>
        <p className="m-0 mt-2 text-ink-soft">It may have been deleted, or the link is wrong.</p>
        <Link href="/app/invoices" className={`${s.primaryButton} mt-6`}>
          Go to invoices
        </Link>
      </div>
    );
  }

  const data = paperData(invoice, profile);
  const due = dueInfo(invoice.dueDate, invoice.status);
  const status = String(invoice.status || "draft").toLowerCase();
  const history = Array.isArray(invoice.statusHistory) && invoice.statusHistory.length
    ? invoice.statusHistory
    : invoice.createdAt
      ? [{ status: "draft", at: invoice.createdAt, legacy: true }]
      : [];

  return (
    <div className="max-w-[1120px] mx-auto">
      <style>{`@media print { @page { size: ${paperSize === "Letter" ? "letter" : "A4"}; margin: 12mm; } }`}</style>

      <div className={`${s.topBar} no-print`}>
        <Link href="/app/invoices" className={s.backLink}>
          <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Invoices
        </Link>
      </div>

      <div className={`${s.header} no-print`}>
        <div className="min-w-0">
          <h1 className={s.title}>{invoice.invoiceNumber || "Invoice preview"}</h1>
          <p className={s.subtitle}>
            {fromEditor ? (
              "Preview of your unsaved changes."
            ) : (
              <>
                {normalizeClient(invoice.client).name || "No client yet"}
                {" · "}
                <span className={`${s.dueText} ${s[`due_${due.tone}`] || ""}`}>{due.label}</span>
              </>
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {saved && status !== "paid" && (
            <button type="button" onClick={() => changeStatus("paid")} disabled={busy} className={s.paidButton}>
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" /> Mark paid
            </button>
          )}
          {saved && status === "paid" && (
            <button type="button" onClick={() => changeStatus("unpaid")} disabled={busy} className={s.secondaryButton}>
              <RotateCcw className="w-4 h-4" aria-hidden="true" /> Mark unpaid
            </button>
          )}
          <button type="button" onClick={goToEdit} className={s.secondaryButton}>
            <Pencil className="w-4 h-4" aria-hidden="true" /> Edit
          </button>
          {saved && (
            <button type="button" onClick={billAgain} className={s.secondaryButton}>
              <Copy className="w-4 h-4" aria-hidden="true" /> Bill again
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_280px] items-start">
        <div id="print-area" ref={paperRef} className={paperSize === "Letter" ? s.letter : s.a4}>
          <InvoicePaper data={data} stampKey={stampKey} />
        </div>

        <aside className="no-print grid gap-6 sm:grid-cols-2 xl:grid-cols-1 xl:sticky xl:top-24 items-start">
          <section className={s.panel} aria-labelledby="send-title">
            <h2 id="send-title" className={s.panelTitle}>Send it</h2>
            <div className="mt-3 relative" ref={mailRef}>
              <button type="button" onClick={() => setMailOpen((o) => !o)} aria-expanded={mailOpen} aria-haspopup="true" className={`${s.primaryButton} w-full`}>
                <Mail className="w-4 h-4" aria-hidden="true" /> Email client
                <ChevronDown className="w-4 h-4 ml-auto" aria-hidden="true" />
              </button>
              {mailOpen && (
                <div className="pop-in absolute z-20 left-0 right-0 mt-1.5 p-1.5 bg-paper rounded-xl shadow-lift border border-line">
                  {[
                    ["new", "Send the invoice", "A short note with the total and due date"],
                    ["friendly", "Friendly reminder", "For a gentle nudge"],
                    ["firm", "Firm reminder", "When it's well past due"],
                  ].map(([tone, label, hint]) => (
                    <a key={tone} href={mailtoFor(tone, invoice, data)} onClick={() => setMailOpen(false)} className="block px-3 py-2 rounded-lg hover:bg-ultra-soft">
                      <span className="block font-bold">{label}</span>
                      <span className="block text-sm text-ink-soft">{hint}</span>
                    </a>
                  ))}
                </div>
              )}
            </div>
            <p className="m-0 mt-2 text-sm text-ink-soft">Opens your mail app with the message written. Save as PDF below and attach it.</p>

            <div className="mt-5 flex items-center justify-between gap-2">
              <span className="text-sm font-bold">Paper</span>
              <div className={s.segmented} role="group" aria-label="Paper size">
                {["A4", "Letter"].map((size) => (
                  <button key={size} type="button" aria-pressed={paperSize === size} onClick={() => setPaperSize(size)} className={`${s.segment} ${paperSize === size ? s.segmentOn : s.segmentOff}`}>
                    {size}
                  </button>
                ))}
              </div>
            </div>
            <button type="button" onClick={() => window.print()} className={`${s.secondaryButton} w-full mt-3`}>
              <Printer className="w-4 h-4" aria-hidden="true" /> Print or save as PDF
            </button>
          </section>

          {saved && history.length > 0 && (
            <section className={s.panel} aria-labelledby="history-title">
              <h2 id="history-title" className={s.panelTitle}>History</h2>
              <ol className="m-0 mt-3 p-0 list-none">
                {history.map((h, i) => (
                  <li key={`${h.status}-${h.at}-${i}`} className={s.historyItem}>
                    <span className={`${s.historyDot} ${s[`dot_${h.status}`] || ""}`} aria-hidden="true" />
                    <p className="m-0 font-bold text-[15px]">{i === 0 ? (h.legacy ? "Created" : `Created, ${HISTORY_LABEL[h.status]?.toLowerCase() || h.status}`) : HISTORY_LABEL[h.status] || h.status}</p>
                    <p className="m-0 text-sm text-ink-soft">
                      {formatDate(h.at)} at {new Date(h.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
