"use client";

import { CheckCircle2, AlarmClock, CalendarDays, PencilLine, CircleDashed } from "lucide-react";
import { dueInfo } from "@/lib/format";

// Where an invoice stands, in plain words and stamp colours:
// "Paid", "12 days late", "Due in 3 days", "Due 4 Jan", "Draft".
const TONES = {
  paid: { cls: "bg-stamp-paid-bg text-stamp-paid-ink", Icon: CheckCircle2 },
  late: { cls: "bg-stamp-late-bg text-stamp-late-ink", Icon: AlarmClock },
  soon: { cls: "bg-stamp-soon-bg text-stamp-soon-ink", Icon: AlarmClock },
  later: { cls: "bg-desk text-ink-soft", Icon: CalendarDays },
  draft: { cls: "bg-desk text-ink-soft", Icon: PencilLine },
  none: { cls: "bg-desk text-ink-soft", Icon: CircleDashed },
};

export default function DueChip({ dueDate, status, className = "" }) {
  const info = dueInfo(dueDate, status);
  // An "overdue" status with no due date still reads as late.
  const tone = String(status).toLowerCase() === "overdue" && info.tone !== "late" ? "late" : info.tone;
  const label = tone === "late" && info.tone !== "late" ? "Overdue" : info.label;
  const { cls, Icon } = TONES[tone] || TONES.none;
  return (
    <span className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-[13px] font-bold whitespace-nowrap ${cls} ${className}`}>
      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
      {label}
    </span>
  );
}
