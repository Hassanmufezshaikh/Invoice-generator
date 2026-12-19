"use client";

import { formatDate, formatMoney } from "@/lib/format";
import { resolveImageUrl } from "@/lib/images";
import { monthLabel, rupeesInWords } from "@/lib/paperwork";

const inr = (n) => formatMoney(Number(n) || 0, "INR");

// A printable payslip. `slip` holds amounts as numbers; `employee` is the
// snapshot stored on the slip (or the picked employee while editing).
export default function SalarySlipSheet({ slip, employee = {}, profile }) {
  const p = profile || {};
  const accent = p.brandColor || "#1C2442";
  const earnings = slip.earnings || [];
  const deductions = slip.deductions || [];
  const gross = earnings.reduce((n, x) => n + (Number(x.amount) || 0), 0);
  const totalDed = deductions.reduce((n, x) => n + (Number(x.amount) || 0), 0);
  const net = gross - totalDed;
  const rows = Math.max(earnings.length, deductions.length, 1);
  const logo = resolveImageUrl(p.logoUrl);
  const signature = resolveImageUrl(p.signatureUrl);
  const stamp = resolveImageUrl(p.stampUrl);

  const details = [
    ["Employee", employee.name],
    ["Employee ID", employee.employeeCode],
    ["Designation", employee.designation],
    ["Department", employee.department],
    ["Date of joining", employee.dateOfJoining ? formatDate(employee.dateOfJoining) : ""],
    ["PAN", employee.pan],
    ["UAN", employee.uan],
    ["Bank", [employee.bankName, employee.accountLast4 ? `a/c ending ${employee.accountLast4}` : ""].filter(Boolean).join(", ")],
    ["Paid days", slip.paidDays],
    ["Loss of pay days", slip.lopDays || 0],
  ].filter(([, v]) => v !== "" && v !== undefined && v !== null);

  return (
    <article className="paper p-6 sm:p-10 text-[14px] leading-relaxed" aria-label={`Payslip for ${monthLabel(slip.month)}`}>
      <div className="h-1.5 -mx-6 sm:-mx-10 -mt-6 sm:-mt-10 mb-6" style={{ background: accent }} aria-hidden="true" />
      <header className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {logo && <img src={logo} alt="" className="h-12 w-12 object-contain" />}
          <div className="min-w-0">
            <p className="m-0 font-display font-bold text-lg">{p.businessName || "Your business name"}</p>
            {p.address && <p className="m-0 text-ink-soft whitespace-pre-line">{p.address}</p>}
          </div>
        </div>
        <div className="text-right shrink-0">
          <p className="m-0 font-display font-extrabold text-xl" style={{ color: accent }}>Payslip</p>
          <p className="m-0 font-bold">{monthLabel(slip.month)}</p>
          {slip.slipNumber && <p className="m-0 text-ink-soft tabular">{slip.slipNumber}</p>}
        </div>
      </header>

      <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-1.5">
        {details.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3 border-b border-line py-1">
            <dt className="text-ink-soft">{k}</dt>
            <dd className="m-0 font-bold text-right">{v}</dd>
          </div>
        ))}
      </dl>

      <table className="w-full mt-6 border-collapse">
        <thead>
          <tr className="border-b-2" style={{ borderColor: accent }}>
            <th className="text-left py-2 pr-2">Earnings</th>
            <th className="text-right py-2 pr-4">Amount</th>
            <th className="text-left py-2 pl-4 border-l border-line">Deductions</th>
            <th className="text-right py-2">Amount</th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }, (_, i) => (
            <tr key={i} className="border-b border-line">
              <td className="py-1.5 pr-2">{earnings[i]?.label || ""}</td>
              <td className="py-1.5 pr-4 text-right tabular">{earnings[i] ? inr(earnings[i].amount) : ""}</td>
              <td className="py-1.5 pl-4 border-l border-line">{deductions[i]?.label || ""}</td>
              <td className="py-1.5 text-right tabular">{deductions[i] ? inr(deductions[i].amount) : ""}</td>
            </tr>
          ))}
          <tr className="font-bold">
            <td className="py-2 pr-2">Gross earnings</td>
            <td className="py-2 pr-4 text-right tabular">{inr(gross)}</td>
            <td className="py-2 pl-4 border-l border-line">Total deductions</td>
            <td className="py-2 text-right tabular">{inr(totalDed)}</td>
          </tr>
        </tbody>
      </table>

      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 px-4 py-3 rounded-xl bg-desk">
        <span className="font-bold">Net pay</span>
        <span className="font-display font-extrabold text-2xl tabular">{inr(net)}</span>
        <span className="w-full text-sm text-ink-soft">{rupeesInWords(net)}</span>
      </div>
      {slip.notes && <p className="m-0 mt-3 text-sm text-ink-soft whitespace-pre-line">{slip.notes}</p>}

      <footer className="mt-8 flex items-end justify-between gap-4">
        <p className="m-0 text-xs text-ink-faint">This is a computer-generated payslip.</p>
        <div className="flex items-end gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {stamp && <img src={stamp} alt="Company stamp" className="h-16 w-16 object-contain opacity-90" />}
          <div className="text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {signature ? <img src={signature} alt="Signature" className="h-12 max-w-[160px] object-contain mx-auto" /> : <div className="h-12 w-36" aria-hidden="true" />}
            <p className="m-0 border-t border-ink pt-1 text-sm">{p.signatureName || "Authorised signatory"}</p>
          </div>
        </div>
      </footer>
    </article>
  );
}
