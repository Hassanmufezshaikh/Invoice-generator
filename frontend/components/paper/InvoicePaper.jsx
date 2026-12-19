"use client";

import { invoicePaperStyles as s } from "@/assets/dummyStyles";
import Stamp from "@/components/fx/Stamp";
import { formatDate, formatMoney } from "@/lib/format";
import { computeTotals } from "@/lib/invoice";
import { useSpringNumber } from "@/lib/motion";

// The invoice as a sheet of paper. One component for the live preview in the
// editor and the printable preview page, so what you edit is what you print.
//
// data       paperData(invoice, profile) from lib/invoice.js
// aiFields   { "client.name": true, items: true, ... } -> highlighter marks
// aiSource   the words the AI read, shown when hovering a marked field
// reveal     write the lines in one by one (after an AI result arrives)
// stampKey   change it to replay the status stamp's thump
// live       spring the totals (editor); static numbers otherwise
// kind       "invoice" (default) or "quote": changes the title and date labels
export default function InvoicePaper({ data, aiFields = {}, aiSource = "", reveal = false, stampKey = 0, live = false, compact = false, kind = "invoice" }) {
  const isQuote = kind === "quote";
  const { subtotal, tax, total } = computeTotals(data.items, data.taxPercent);
  const accent = data.brandColor || "#1C2442";
  const money = (n) => formatMoney(n, data.currency);
  const ai = (key) => Boolean(aiFields[key]);
  const aiTitle = aiSource ? `Filled in by AI from: “${aiSource.slice(0, 140)}${aiSource.length > 140 ? "…" : ""}”` : "Filled in by AI";
  const mark = (k) => ({ on: ai(k), title: aiTitle });
  const line = (i) => (reveal ? { className: "write-in", style: { "--i": i } } : {});
  const statusStamp = ["paid", "overdue"].includes(String(data.status).toLowerCase()) ? data.status : null;

  return (
    <article className={`${s.sheet} ${compact ? s.sheetCompact : s.sheetFull}`} aria-label={`${isQuote ? "Quotation" : "Invoice"} ${data.invoiceNumber || "preview"}`}>
      <div className={s.accentBar} style={{ background: accent }} aria-hidden="true" />

      <header className={s.header}>
        <div className="flex items-start gap-3 min-w-0">
          {data.logo ? (
            <img
              src={data.logo}
              alt=""
              className={s.logo}
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          ) : (
            <div className={s.logoFallback} style={{ background: accent }} aria-hidden="true">
              {(data.from.name || "?").charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <p className={s.fromName}>{data.from.name || <span className={s.placeholder}>Your business name</span>}</p>
            {data.from.address && <p className={s.small}>{data.from.address}</p>}
            {(data.from.email || data.from.phone) && (
              <p className={s.small}>{[data.from.email, data.from.phone].filter(Boolean).join(", ")}</p>
            )}
            {data.from.taxId && <p className={s.small}>Tax ID {data.from.taxId}</p>}
          </div>
        </div>
        <div className="text-right shrink-0">
          <p className={s.title} style={{ color: accent }}>{isQuote ? "Quotation" : "Invoice"}</p>
          <p className={`${s.small} tabular`}>{data.invoiceNumber || "Number on save"}</p>
        </div>
      </header>

      <section className={compact ? s.metaStack : s.metaGrid}>
        <div className="min-w-0">
          <p className={s.label}>{isQuote ? "Prepared for" : "Bill to"}</p>
          <p className={s.clientName}>
            <Mark {...mark("client.name")}>{data.client.name || <span className={s.placeholder}>Client name</span>}</Mark>
          </p>
          {data.client.address && (
            <p className={s.small}>
              <Mark {...mark("client.address")}>{data.client.address}</Mark>
            </p>
          )}
          {data.client.email && (
            <p className={s.small}>
              <Mark {...mark("client.email")}>{data.client.email}</Mark>
            </p>
          )}
          {data.client.phone && (
            <p className={s.small}>
              <Mark {...mark("client.phone")}>{data.client.phone}</Mark>
            </p>
          )}
        </div>
        <dl className={compact ? s.datesStack : s.dates}>
          <div>
            <dt className={s.label}>Issued</dt>
            <dd className={s.dateValue}>
              <Mark {...mark("issueDate")}>{formatDate(data.issueDate) || "—"}</Mark>
            </dd>
          </div>
          <div>
            <dt className={s.label}>{isQuote ? "Valid until" : "Due"}</dt>
            <dd className={s.dateValue}>
              <Mark {...mark("dueDate")}>{formatDate(data.dueDate) || "—"}</Mark>
            </dd>
          </div>
        </dl>
      </section>

      <table className={s.table}>
        <thead>
          <tr className={s.headRow} style={{ borderColor: accent }}>
            <th className="text-left font-bold py-2 pr-3">Description</th>
            <th className="text-right font-bold py-2 px-2 w-[14%]">Qty</th>
            <th className="text-right font-bold py-2 px-2 w-[22%]">Price</th>
            <th className="text-right font-bold py-2 pl-2 w-[22%]">Amount</th>
          </tr>
        </thead>
        <tbody>
          {data.items.length === 0 && (
            <tr>
              <td colSpan={4} className={`${s.cell} ${s.placeholder} text-center py-6`}>
                Line items appear here as you add them.
              </td>
            </tr>
          )}
          {data.items.map((it, i) => (
            <tr key={it.id || i} {...line(i)} className={`${s.row} ${line(i).className || ""}`}>
              <td className={`${s.cell} pr-3`}>
                <Mark {...mark("items")}>{it.description || <span className={s.placeholder}>Item</span>}</Mark>
              </td>
              <td className={`${s.cell} px-2 text-right tabular`}>{Number(it.qty || 0)}</td>
              <td className={`${s.cell} px-2 text-right tabular`}>{money(it.unitPrice)}</td>
              <td className={`${s.cell} pl-2 text-right tabular font-bold`}>{money(Number(it.qty || 0) * Number(it.unitPrice || 0))}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <section className={s.bottomGrid}>
        <div className={`min-w-0 ${reveal ? "write-in" : ""}`} style={reveal ? { "--i": data.items.length } : undefined}>
          {data.notes ? (
            <>
              <p className={s.label}>Notes</p>
              <p className={`${s.small} whitespace-pre-line`}>
                <Mark {...mark("notes")}>{data.notes}</Mark>
              </p>
            </>
          ) : null}
        </div>
        <Totals subtotal={subtotal} tax={tax} total={total} taxPercent={data.taxPercent} money={money} live={live} aiTax={ai("taxPercent")} aiTitle={aiTitle} />
      </section>

      <footer className={s.footer}>
        <div className="min-w-0">
          {data.signature && (
            <img
              src={data.signature}
              alt="Signature"
              className={s.signature}
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          )}
          {(data.signatureName || data.signatureTitle) && (
            <p className={s.small}>
              <span className="font-bold text-ink">{data.signatureName}</span>
              {data.signatureTitle ? `, ${data.signatureTitle}` : ""}
            </p>
          )}
        </div>
        {data.stamp && (
          <img
            src={data.stamp}
            alt="Company stamp"
            className={s.companyStamp}
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        )}
        {/* Blank space kept for the status stamp so it never covers figures. */}
        <div className={s.stampZone}>
          {statusStamp && <Stamp key={stampKey} status={statusStamp} animate={stampKey > 0} />}
        </div>
      </footer>
      <p className={s.thanks}>{isQuote ? "Prices are valid until the date above." : "Thank you for your business."}</p>
    </article>
  );
}

function Mark({ on, title, children }) {
  if (!on) return children;
  return (
    <span className="ai-mark" title={title}>
      {children}
      <span className="sr-only"> (filled in by AI, please check)</span>
    </span>
  );
}

function Totals({ subtotal, tax, total, taxPercent, money, live, aiTax, aiTitle }) {
  const springTotal = useSpringNumber(total);
  const shownTotal = live ? springTotal : total;
  // No tax (e.g. not GST-registered): show only the total, no "Tax 0%" line.
  const noTax = !Number(taxPercent);
  return (
    <dl className={s.totals}>
      {!noTax && (
      <div className={s.totalRow}>
        <dt>Subtotal</dt>
        <dd className="tabular">{money(subtotal)}</dd>
      </div>
      )}
      {!noTax && (
      <div className={s.totalRow}>
        <dt>
          {aiTax ? (
            <span className="ai-mark" title={aiTitle}>
              Tax {taxPercent}%
            </span>
          ) : (
            `Tax ${taxPercent}%`
          )}
        </dt>
        <dd className="tabular">{money(tax)}</dd>
      </div>
      )}
      <div className={s.grandRow}>
        <dt>Total</dt>
        <dd className="tabular">
          <span aria-hidden={live ? "true" : undefined}>{money(shownTotal)}</span>
          {live && <span className="sr-only">{money(total)}</span>}
        </dd>
      </div>
    </dl>
  );
}
