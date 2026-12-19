"use client";

import { formatDate, formatMoney } from "@/lib/format";
import { monthLabel, rupeesInWords } from "@/lib/paperwork";

const MODE = { cash: "cash", upi: "UPI", bank: "bank transfer", cheque: "cheque" };
// Commonly expected on cash receipts above ₹5,000 (Indian Stamp Act; states vary).
const STAMP_ABOVE = 5000;

// One month's rent receipt. Several are printed one after another.
export default function RentReceiptSheet({ r, month, index }) {
  const [y, m] = month.split("-");
  const day = String(Math.min(Number(r.paymentDay) || 1, 28)).padStart(2, "0");
  const amount = Number(r.monthlyRent) || 0;
  const number = r.receiptNumber ? `${r.receiptNumber}/${index + 1}` : `${index + 1}`;
  const needsStamp = r.paymentMode === "cash" && amount > STAMP_ABOVE;

  return (
    <article className="paper break-inside-avoid p-6 sm:p-8 text-[15px] leading-relaxed" aria-label={`Rent receipt for ${monthLabel(month)}`}>
      <header className="flex items-start justify-between gap-4 border-b-2 border-ink pb-3">
        <h3 className="m-0 font-display font-extrabold text-xl">Rent receipt</h3>
        <div className="text-right text-sm">
          <p className="m-0">No. <span className="tabular font-bold">{number}</span></p>
          <p className="m-0">Date: <span className="font-bold">{formatDate(`${y}-${m}-${day}`)}</span></p>
        </div>
      </header>
      <p className="m-0 mt-4">
        Received with thanks from <b>{r.tenantName || "Tenant name"}</b> the sum of{" "}
        <b className="tabular">{formatMoney(amount, "INR")}</b> ({rupeesInWords(amount)}) by {MODE[r.paymentMode] || "UPI"} towards
        the rent of the property at <b>{r.propertyAddress || "Property address"}</b> for the month of <b>{monthLabel(month)}</b>.
      </p>
      {r.notes && <p className="m-0 mt-2 text-sm text-ink-soft whitespace-pre-line">{r.notes}</p>}
      <footer className="mt-6 flex items-end justify-between gap-4">
        <div className="text-sm min-w-0">
          <p className="m-0 font-bold">{r.landlordName || "Landlord name"} (landlord)</p>
          {r.landlordPan && <p className="m-0">PAN: <span className="tabular">{r.landlordPan}</span></p>}
          {r.landlordAddress && <p className="m-0 text-ink-soft whitespace-pre-line">{r.landlordAddress}</p>}
        </div>
        <div className="flex items-end gap-4 shrink-0">
          {needsStamp && (
            <div className="w-16 h-20 border-2 border-dashed border-ink-faint rounded flex items-center justify-center text-[11px] text-center text-ink-faint leading-tight p-1">
              Revenue stamp
            </div>
          )}
          <div className="text-center">
            {r.signatureDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={r.signatureDataUrl} alt="Landlord's signature" className="h-14 max-w-[180px] object-contain mx-auto" />
            ) : (
              <div className="h-14 w-40" aria-hidden="true" />
            )}
            <p className="m-0 border-t border-ink pt-1 text-sm">Landlord&apos;s signature</p>
          </div>
        </div>
      </footer>
    </article>
  );
}
