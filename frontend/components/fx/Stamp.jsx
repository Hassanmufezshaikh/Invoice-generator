"use client";

// A rubber stamp for an invoice's status. The parent positions it (absolute,
// over blank space on the paper). `animate` plays the thump: pass true only
// when the person just changed the status, never on page load.
const STAMPS = {
  paid: { text: "PAID", color: "#1E9E6A", rotate: -12 },
  overdue: { text: "LATE", color: "#E5484D", rotate: 8 },
  draft: { text: "DRAFT", color: "#7A84A3", rotate: -6 },
};

export default function Stamp({ status, animate = false, className = "", style }) {
  const s = STAMPS[String(status || "").toLowerCase()];
  if (!s) return null;
  return (
    <div
      aria-hidden="true"
      className={`stamp pointer-events-none select-none ${animate ? "stamp-thump" : ""} ${className}`}
      style={{ "--stamp-rotate": `${s.rotate}deg`, color: s.color, borderColor: s.color, ...style }}
    >
      {s.text}
    </div>
  );
}
