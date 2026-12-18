"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { addDaysISO, formatDate, formatMoney, todayISO } from "@/lib/format";
import { BANK_RATE, msmeInterest } from "@/lib/msmeInterest";
import UpgradeCard from "@/components/UpgradeCard";
import { getPaidStyles as s } from "@/assets/dummyStyles";

// Public, no-login MSMED Act interest calculator. Nothing leaves the browser.
export default function LatePaymentCalculator() {
  const [amount, setAmount] = useState("50000");
  const [issued, setIssued] = useState(() => addDaysISO(todayISO(), -75));
  const [due, setDue] = useState(() => addDaysISO(todayISO(), -45));
  const [rate, setRate] = useState(String(BANK_RATE.rate));

  const r = useMemo(
    () => msmeInterest({ principal: Number(amount) || 0, acceptanceDate: issued, dueDate: due, bankRate: Number(rate) || 0 }),
    [amount, issued, due, rate]
  );

  const decimal = (set) => (e) => {
    const t = e.target.value.trim();
    if (/^\d*\.?\d{0,2}$/.test(t)) set(t);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start">
      <form className="paper p-6 grid gap-4" onSubmit={(e) => e.preventDefault()} aria-label="Late payment details">
        <div>
          <label className={s.label} htmlFor="calc-amount">Unpaid amount (₹)</label>
          <input id="calc-amount" inputMode="decimal" value={amount} onChange={decimal(setAmount)} className={s.input} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={s.label} htmlFor="calc-issued">Invoice / delivery date</label>
            <input id="calc-issued" type="date" value={issued} onChange={(e) => setIssued(e.target.value)} className={s.input} />
          </div>
          <div>
            <label className={s.label} htmlFor="calc-due">Agreed due date</label>
            <input id="calc-due" type="date" value={due} onChange={(e) => setDue(e.target.value)} className={s.input} />
          </div>
        </div>
        <div>
          <label className={s.label} htmlFor="calc-rate">RBI Bank Rate (%)</label>
          <input id="calc-rate" inputMode="decimal" value={rate} onChange={decimal(setRate)} className={s.input} aria-describedby="calc-rate-hint" />
          <p id="calc-rate-hint" className={s.note}>
            {BANK_RATE.rate}% on {formatDate(BANK_RATE.asOf)} ({BANK_RATE.source}). Change it if the RBI has changed it since.
          </p>
        </div>
        <p className={s.note}>
          Leave the due date empty if you never agreed one: payment is then due 15 days after delivery. An agreed period longer than 45 days counts as 45.
        </p>
      </form>

      <div className="grid gap-4">
        <div className="paper p-6" aria-live="polite">
          <p className={s.statLabel}>Interest your client owes today</p>
          <p className="m-0 mt-1 font-display font-extrabold text-4xl tabular text-stamp-late-ink">{formatMoney(r.interest, "INR")}</p>
          <p className="m-0 mt-2 text-ink-soft">
            Total payable: <span className="font-bold text-ink tabular">{formatMoney(r.totalDue, "INR")}</span>
          </p>
          <dl className="m-0 mt-4 grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-ink-soft">Payment was due</dt>
              <dd className="m-0 font-bold">{r.appointedDay ? formatDate(r.appointedDay) : "–"}</dd>
            </div>
            <div>
              <dt className="text-ink-soft">Days late</dt>
              <dd className="m-0 font-bold tabular">{r.daysLate}</dd>
            </div>
            <div>
              <dt className="text-ink-soft">Interest rate</dt>
              <dd className="m-0 font-bold tabular">{r.annualRate}% a year</dd>
            </div>
            <div>
              <dt className="text-ink-soft">Compounding</dt>
              <dd className="m-0 font-bold">Monthly</dd>
            </div>
          </dl>
        </div>

        <div className="paper p-6">
          <p className="m-0 font-display font-bold text-xl">Send the reminder and the demand notice in minutes</p>
          <p className="m-0 mt-1 text-ink-soft">
            Track who owes you, send reminders on WhatsApp in English or Hindi, and print a demand notice with this interest worked out.
          </p>
          <Link href="/signup" className={`${s.primaryButton} mt-4`}>
            Start free <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
          <UpgradeCard status="waitlist" feature="recovery_pack" source="calculator" />
        </div>
      </div>
    </div>
  );
}
