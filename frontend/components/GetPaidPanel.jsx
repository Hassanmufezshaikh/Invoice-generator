"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Copy, Mail, MessageCircle, FileWarning, Landmark } from "lucide-react";
import { API_BASE, apiFetch } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/format";
import { FREE_STAGES, baseDueDate, mailtoLink, reminderPlan, reminderText, whatsappLink } from "@/lib/reminders";
import { BANK_RATE, msmeEligibility, msmeInterest } from "@/lib/msmeInterest";
import { computeTotals } from "@/lib/invoice";
import { useRecoveryAccess } from "@/lib/recovery";
import { invoiceKey, invoicePath } from "@/lib/useInvoiceActions";
import { useStoredFlag } from "@/lib/storedFlag";
import { useToast } from "@/components/fx/Toaster";
import UpgradeCard from "@/components/UpgradeCard";
import { getPaidStyles as s } from "@/assets/dummyStyles";

const STATE_LABEL = { sent: "Sent", now: "Send now", skipped: "Skipped", later: "" };

// MSMED interest for an outstanding invoice, or null when it doesn't apply.
export function invoiceInterest(invoice, profile, bankRate = BANK_RATE.rate) {
  if (!msmeEligibility(invoice, profile).eligible) return null;
  const { total } = computeTotals(invoice.items, invoice.taxPercent);
  const r = msmeInterest({ principal: total, acceptanceDate: invoice.issueDate, dueDate: invoice.dueDate, bankRate });
  return r.daysLate > 0 ? r : null;
}

// The "Get paid" panel on the invoice preview: where the reminder sequence
// stands, the message for the chosen stage, and one-click WhatsApp / email.
export default function GetPaidPanel({ invoice, data, profile, onChange }) {
  const toast = useToast();
  const [hindi, setHindi] = useStoredFlag("pti_reminder_hindi");
  const lang = hindi ? "hi" : "en";
  const plan = useMemo(() => reminderPlan(invoice), [invoice]);
  const [stageKey, setStageKey] = useState(() => plan.current?.key || plan.upcoming?.key || "friendly");
  // Edits and "opened in WhatsApp/email" belong to one template: a new stage or
  // language starts again from that template.
  const [edit, setEdit] = useState({ base: null, text: "" });
  const [pending, setPending] = useState({ base: null, channel: null }); // opened, not yet confirmed as sent
  const [logging, setLogging] = useState(false);
  const access = useRecoveryAccess(invoice?._id);

  const eligibility = msmeEligibility(invoice, profile);
  const interest = invoiceInterest(invoice, profile);
  const stage = plan.stages.find((st) => st.key === stageKey) || plan.stages[0];
  const needsPack = !FREE_STAGES.includes(stage.key);
  const packOpen = !needsPack || access.status === "unlocked";

  // Days late and dates count from the MSMED default when there's no due date.
  const msgData = useMemo(() => ({ ...data, dueDate: baseDueDate(invoice) }), [data, invoice]);
  const message = useMemo(
    () => reminderText(stage.key, lang, msgData, { interest: packOpen ? interest : null }),
    [stage.key, lang, msgData, interest, packOpen]
  );

  const text = edit.base === message.body ? edit.text : message.body;
  const setText = (t) => setEdit({ base: message.body, text: t });
  const pendingChannel = pending.base === message.body ? pending.channel : null;
  const setPendingChannel = (channel) => setPending({ base: message.body, channel });

  const client = data.client || {};

  async function markSent(channel) {
    setLogging(true);
    try {
      const res = await apiFetch(`${API_BASE}/api/invoices/${encodeURIComponent(invoiceKey(invoice))}/reminders`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ stage: stage.key, channel }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) throw new Error();
      onChange?.(json.data);
      setPendingChannel(null);
      toast({ message: `${stage.label} marked as sent.`, tone: "success", duration: 2500 });
      const next = reminderPlan(json.data).upcoming;
      if (next) setStageKey(next.key);
    } catch {
      toast({ message: "Couldn't save that. Check your connection and try again.", tone: "error" });
    } finally {
      setLogging(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setPendingChannel("copy");
      toast({ message: "Message copied.", tone: "info", duration: 2000 });
    } catch {
      toast({ message: "Couldn't copy. Select the text and copy it yourself.", tone: "error" });
    }
  }

  return (
    <section className={s.panel} aria-labelledby="getpaid-title">
      <h2 id="getpaid-title" className={s.panelTitle}>Get paid</h2>

      {interest ? (
        <p className={s.interest}>
          <span className="block font-bold">Interest owed so far: {formatMoney(interest.interest, invoice.currency)}</span>
          {interest.daysLate} days past {formatDate(interest.appointedDay)} at {interest.annualRate}% a year (3 × RBI Bank Rate), MSMED Act s.16.
        </p>
      ) : (
        invoice.currency === "INR" &&
        !profile?.udyamNumber && (
          <p className={s.note}>
            {eligibility.reason}{" "}
            <Link href="/app/business" className={s.textLink}>Add it</Link>
          </p>
        )
      )}

      <ol className={s.stageList}>
        {plan.stages.map((st) => (
          <li key={st.key} className={s.stage}>
            <span className={`${s.stageDot} ${s[`dot_${st.state}`]}`} aria-hidden="true" />
            <button
              type="button"
              onClick={() => setStageKey(st.key)}
              aria-pressed={st.key === stage.key}
              className={`${s.stageButton} ${st.key === stage.key ? s.stageSelected : ""}`}
            >
              <span className="block font-bold text-[15px]">{st.label}</span>
              <span className={`${s.stageState} ${s[`state_${st.state}`]}`}>
                {st.state === "sent"
                  ? `Sent ${formatDate(st.sentAt, { day: "numeric", month: "short" })}`
                  : STATE_LABEL[st.state] || (st.date ? formatDate(st.date, { day: "numeric", month: "short" }) : st.hint)}
              </span>
            </button>
          </li>
        ))}
      </ol>

      <div className="mt-4 flex items-center justify-between gap-2">
        <span className="text-sm font-bold">{stage.label}</span>
        <div className={s.segmented} role="group" aria-label="Message language">
          {[
            [false, "English"],
            [true, "हिंदी"],
          ].map(([val, label]) => (
            <button
              key={label}
              type="button"
              aria-pressed={hindi === val}
              onClick={() => setHindi(val)}
              className={`${s.segment} ${hindi === val ? s.segmentOn : s.segmentOff}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {!packOpen ? (
        <UpgradeCard status={access.status === "loading" ? "locked" : access.status} onUnlock={access.unlock} source="panel" />
      ) : (
        <>
          <label htmlFor="reminder-text" className="sr-only">Message</label>
          <textarea id="reminder-text" value={text} onChange={(e) => setText(e.target.value)} className={s.message} lang={lang} />

          <div className={s.actions}>
            <a
              href={whatsappLink(client.phone, text)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setPendingChannel("whatsapp")}
              className={s.whatsappButton}
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" /> WhatsApp
            </a>
            <a href={mailtoLink(client.email, message.subject, text)} onClick={() => setPendingChannel("email")} className={s.actionButton}>
              <Mail className="w-4 h-4" aria-hidden="true" /> Email
            </a>
            <button type="button" onClick={copy} className={s.actionButton}>
              <Copy className="w-4 h-4" aria-hidden="true" /> Copy
            </button>
          </div>
          {!client.phone && <p className={s.note}>No phone number on this invoice: WhatsApp will ask you to pick the chat.</p>}

          {pendingChannel ? (
            <div className={s.confirm}>
              <span>Sent it?</span>
              <button type="button" onClick={() => markSent(pendingChannel)} disabled={logging} className={s.primaryButton}>
                {logging ? "Saving…" : "Mark as sent"}
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => markSent("copy")} disabled={logging} className={`${s.secondaryButton} w-full mt-3`}>
              Already sent it another way
            </button>
          )}

          {stage.key === "legal" && (
            <div className="mt-4 flex flex-col gap-2">
              <Link href={invoicePath(invoice, "/notice")} className={s.textLink}>
                <FileWarning className="w-4 h-4" aria-hidden="true" /> Prepare the demand notice
              </Link>
              <Link href={invoicePath(invoice, "/samadhaan")} className={s.textLink}>
                <Landmark className="w-4 h-4" aria-hidden="true" /> Delayed-payment filing pack (MSME ODR)
              </Link>
            </div>
          )}
        </>
      )}
    </section>
  );
}
