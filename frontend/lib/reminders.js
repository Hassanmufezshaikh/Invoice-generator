// The "Get paid" reminder sequence: which nudge is due for an invoice, and the
// message text in English or Hindi. Messages are sent by the user from their
// own WhatsApp or mail app (wa.me / mailto links); the app only records that
// they did (POST /api/invoices/:id/reminders).
//
// The Hindi templates were written by hand. Have a native speaker proofread
// them before relying on them.

import { addDaysISO, daysFromToday, formatDate, formatMoney, todayISO } from "@/lib/format";
import { computeTotals } from "@/lib/invoice";

// `offset` is days relative to the due date.
export const STAGES = [
  { key: "before", offset: -3, label: "Heads-up", hint: "3 days before the due date" },
  { key: "due", offset: 0, label: "Due today", hint: "On the due date" },
  { key: "friendly", offset: 7, label: "Friendly reminder", hint: "1 week late" },
  { key: "firm", offset: 15, label: "Firm reminder", hint: "15 days late" },
  { key: "final", offset: 30, label: "Final notice", hint: "30 days late, with interest" },
  { key: "legal", offset: 45, label: "Demand notice", hint: "45 days late: formal notice" },
];

// Free accounts get these stages; the rest are part of a recovery pack.
export const FREE_STAGES = ["before", "due", "friendly", "firm"];

// The date reminders count from. Without a due date, payment is due 15 days
// after the invoice date (MSMED Act s.15 default).
export function baseDueDate(invoice) {
  if (invoice?.dueDate) return invoice.dueDate;
  if (invoice?.issueDate) return addDaysISO(invoice.issueDate, 15);
  return "";
}

// Where each stage stands for this invoice, and which one to act on now.
// Returns { stages: [{...stage, date, sentAt, state}], current, upcoming }
//   state: "sent" | "now" | "skipped" | "later"
//   current: the stage to send today (or null), upcoming: the next one after it.
export function reminderPlan(invoice, today = todayISO()) {
  const due = baseDueDate(invoice);
  const log = Array.isArray(invoice?.reminderLog) ? invoice.reminderLog : [];
  const sentAt = (key) => {
    const hits = log.filter((l) => l.stage === key);
    return hits.length ? hits[hits.length - 1].at : null;
  };
  const todayDays = daysFromToday(today) ?? 0; // 0 unless a fixed day is passed

  const rows = STAGES.map((st) => {
    const date = due ? addDaysISO(due, st.offset) : "";
    const reached = date ? (daysFromToday(date) ?? 1) <= todayDays : false;
    return { ...st, date, sentAt: sentAt(st.key), reached };
  });

  // The latest stage whose date has arrived is the one that matters; earlier
  // unsent ones are skipped rather than sent late, one after another.
  let latest = -1;
  rows.forEach((r, i) => {
    if (r.reached) latest = i;
  });
  const lastSent = rows.reduce((acc, r, i) => (r.sentAt ? i : acc), -1);

  const stages = rows.map((r, i) => {
    let state = "later";
    if (r.sentAt) state = "sent";
    else if (i === latest && i > lastSent) state = "now";
    else if (r.reached) state = "skipped";
    return { ...r, state };
  });

  const current = stages.find((r) => r.state === "now") || null;
  const upcoming = stages.find((r, i) => r.state === "later" && i > Math.max(latest, lastSent)) || null;
  return { stages, current, upcoming };
}

/* ---------- message text ---------- */

function facts(data, extra = {}) {
  const { total } = computeTotals(data.items, data.taxPercent);
  const late = -(daysFromToday(data.dueDate) ?? 0);
  return {
    num: data.invoiceNumber || "",
    amount: formatMoney(total, data.currency),
    due: formatDate(data.dueDate),
    late: late > 0 ? late : 0,
    first: (data.client?.name || "").trim(),
    sender: data.signatureName || data.from?.name || "",
    business: data.from?.name || "",
    payBy: formatDate(addDaysISO(todayISO(), 7)),
    interest: extra.interest ? formatMoney(extra.interest.interest, data.currency) : "",
    totalWithInterest: extra.interest ? formatMoney(extra.interest.totalDue, data.currency) : "",
    rate: extra.interest ? `${extra.interest.annualRate}%` : "",
  };
}

const EN = {
  before: (f) => ({
    subject: `Invoice ${f.num} is due on ${f.due}`,
    body: `Hi ${f.first || "there"},\n\nA quick heads-up: invoice ${f.num} for ${f.amount} is due on ${f.due}. Please let me know if you need anything from me to process it.\n\nThanks,\n${f.sender}`,
  }),
  due: (f) => ({
    subject: `Invoice ${f.num} is due today`,
    body: `Hi ${f.first || "there"},\n\nInvoice ${f.num} for ${f.amount} is due today. If the payment is already on its way, thank you.\n\nRegards,\n${f.sender}`,
  }),
  friendly: (f) => ({
    subject: `Friendly reminder: invoice ${f.num}`,
    body: `Hi ${f.first || "there"},\n\nJust a friendly reminder that invoice ${f.num} for ${f.amount} was due on ${f.due}. If you've already paid, thank you, and please ignore this note.\n\nRegards,\n${f.sender}`,
  }),
  firm: (f) => ({
    subject: `Overdue: invoice ${f.num} (${f.amount})`,
    body: `Hello ${f.first || "there"},\n\nInvoice ${f.num} for ${f.amount} is now ${f.late} days overdue. Please arrange payment by ${f.payBy}.\n\nIf there is a problem with the invoice, reply to this message and we'll sort it out.\n\nRegards,\n${f.sender}`,
  }),
  final: (f) => ({
    subject: `Final notice: invoice ${f.num} is ${f.late} days overdue`,
    body: f.interest
      ? `Dear ${f.first || "Sir/Madam"},\n\nInvoice ${f.num} for ${f.amount}, due on ${f.due}, is still unpaid after ${f.late} days.\n\n${f.business} is a registered MSME. Under Section 16 of the MSMED Act, 2006, delayed payments carry compound interest at three times the RBI Bank Rate (${f.rate} a year). Interest so far: ${f.interest}, making ${f.totalWithInterest} payable today.\n\nPlease pay by ${f.payBy} to avoid a formal demand notice.\n\nRegards,\n${f.sender}`
      : `Dear ${f.first || "Sir/Madam"},\n\nInvoice ${f.num} for ${f.amount}, due on ${f.due}, is still unpaid after ${f.late} days.\n\nPlease pay by ${f.payBy}. If we don't hear from you, we will have to send a formal demand notice.\n\nRegards,\n${f.sender}`,
  }),
  legal: (f) => ({
    subject: `Invoice ${f.num}: formal demand notice to follow`,
    body: `Dear ${f.first || "Sir/Madam"},\n\nDespite our reminders, invoice ${f.num} for ${f.amount} remains unpaid ${f.late} days after the due date.\n\nWe are sending a formal demand notice${f.interest ? ` for ${f.totalWithInterest}, including interest under the MSMED Act` : ""}. If payment is not received within 15 days of that notice, we will take the matter further${f.interest ? ", including a reference to the MSE Facilitation Council" : ""}.\n\nRegards,\n${f.sender}`,
  }),
};

const HI = {
  before: (f) => ({
    subject: `इनवॉइस ${f.num} की देय तिथि ${f.due} है`,
    body: `नमस्ते ${f.first || "जी"},\n\nयाद दिलाना चाहते हैं कि इनवॉइस ${f.num} (${f.amount}) का भुगतान ${f.due} तक देय है। अगर भुगतान के लिए हमसे कुछ चाहिए तो बताइए।\n\nधन्यवाद,\n${f.sender}`,
  }),
  due: (f) => ({
    subject: `इनवॉइस ${f.num} का भुगतान आज देय है`,
    body: `नमस्ते ${f.first || "जी"},\n\nइनवॉइस ${f.num} (${f.amount}) का भुगतान आज देय है। अगर आपने भुगतान कर दिया है, तो धन्यवाद।\n\nसादर,\n${f.sender}`,
  }),
  friendly: (f) => ({
    subject: `याद दिलाना: इनवॉइस ${f.num}`,
    body: `नमस्ते ${f.first || "जी"},\n\nविनम्र अनुस्मारक: इनवॉइस ${f.num} (${f.amount}) का भुगतान ${f.due} को देय था। अगर आपने भुगतान कर दिया है, तो धन्यवाद, कृपया इस संदेश को अनदेखा करें।\n\nसादर,\n${f.sender}`,
  }),
  firm: (f) => ({
    subject: `बकाया: इनवॉइस ${f.num} (${f.amount})`,
    body: `नमस्ते ${f.first || "जी"},\n\nइनवॉइस ${f.num} (${f.amount}) का भुगतान अब ${f.late} दिन से बकाया है। कृपया ${f.payBy} तक भुगतान करें।\n\nअगर इनवॉइस में कोई समस्या है, तो इस संदेश का जवाब दें, हम उसे ठीक कर देंगे।\n\nसादर,\n${f.sender}`,
  }),
  final: (f) => ({
    subject: `अंतिम सूचना: इनवॉइस ${f.num} ${f.late} दिन से बकाया`,
    body: f.interest
      ? `आदरणीय ${f.first || "महोदय/महोदया"},\n\nइनवॉइस ${f.num} (${f.amount}), जो ${f.due} को देय था, ${f.late} दिन बाद भी बकाया है।\n\n${f.business} एक पंजीकृत MSME है। MSMED अधिनियम, 2006 की धारा 16 के अनुसार देर से भुगतान पर RBI बैंक दर के तीन गुना (${f.rate} सालाना) की दर से चक्रवृद्धि ब्याज लगता है। अब तक का ब्याज: ${f.interest}, यानी आज कुल ${f.totalWithInterest} देय है।\n\nकृपया ${f.payBy} तक भुगतान करें, ताकि औपचारिक डिमांड नोटिस भेजने की ज़रूरत न पड़े।\n\nसादर,\n${f.sender}`
      : `आदरणीय ${f.first || "महोदय/महोदया"},\n\nइनवॉइस ${f.num} (${f.amount}), जो ${f.due} को देय था, ${f.late} दिन बाद भी बकाया है।\n\nकृपया ${f.payBy} तक भुगतान करें। जवाब न मिलने पर हमें औपचारिक डिमांड नोटिस भेजना होगा।\n\nसादर,\n${f.sender}`,
  }),
  legal: (f) => ({
    subject: `इनवॉइस ${f.num}: औपचारिक डिमांड नोटिस`,
    body: `आदरणीय ${f.first || "महोदय/महोदया"},\n\nहमारे अनुस्मारकों के बावजूद इनवॉइस ${f.num} (${f.amount}) देय तिथि के ${f.late} दिन बाद भी बकाया है।\n\nहम औपचारिक डिमांड नोटिस भेज रहे हैं${f.interest ? `, जिसमें MSMED अधिनियम के तहत ब्याज सहित ${f.totalWithInterest} की मांग है` : ""}। नोटिस के 15 दिन के भीतर भुगतान न मिलने पर हम आगे की कार्रवाई करेंगे${f.interest ? `, जिसमें MSE फैसिलिटेशन काउंसिल को मामला भेजना शामिल है` : ""}।\n\nसादर,\n${f.sender}`,
  }),
};

// { subject, body } for a stage. lang: "en" | "hi". `interest` is msmeInterest()
// output, passed only when the invoice is eligible.
export function reminderText(stage, lang, data, { interest } = {}) {
  const set = lang === "hi" ? HI : EN;
  const make = set[stage] || set.friendly;
  return make(facts(data, { interest }));
}

/* ---------- links ---------- */

// wa.me wants the full international number, digits only. A 10-digit number
// (or 0 + 10 digits) is taken as Indian.
export function whatsappNumber(phone) {
  let d = String(phone || "").replace(/\D/g, "");
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  if (d.length === 10) d = `91${d}`;
  return d.length >= 11 && d.length <= 15 ? d : "";
}

// Without a number, wa.me opens WhatsApp and lets the user pick the chat.
export function whatsappLink(phone, text) {
  const n = whatsappNumber(phone);
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}

export function mailtoLink(to, subject, body) {
  return `mailto:${encodeURIComponent(to || "")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

// The first email with the invoice itself (not a reminder).
export function newInvoiceMail(data) {
  const { total } = computeTotals(data.items, data.taxPercent);
  const amount = formatMoney(total, data.currency);
  const num = data.invoiceNumber || "your invoice";
  const due = formatDate(data.dueDate);
  const first = (data.client?.name || "").trim() || "there";
  const sender = data.signatureName || data.from?.name || "";
  const lines = data.items
    .map((it) => `- ${it.description || "Item"}: ${formatMoney(Number(it.qty || 0) * Number(it.unitPrice || 0), data.currency)}`)
    .join("\n");
  return mailtoLink(
    data.client?.email,
    `Invoice ${num} from ${data.from?.name || sender}`.trim(),
    `Hi ${first},\n\nPlease find invoice ${num} for ${amount} attached${due ? `, due on ${due}` : ""}.\n\n${lines}\n\nThank you for your business.\n\n${sender}`
  );
}
