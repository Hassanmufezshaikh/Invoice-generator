"use client";

import { Check } from "lucide-react";

const PRESETS = [
  ["#1C2442", "Ink"],
  ["#3346F0", "Blue"],
  ["#0E7490", "Teal"],
  ["#1E9E6A", "Green"],
  ["#B45309", "Amber"],
  ["#BE123C", "Red"],
  ["#7C3AED", "Violet"],
];

// Accent colour for one document. "" means "use the profile's brand colour".
export default function AccentPicker({ value = "", profileColor = "", onChange, id = "accent" }) {
  const current = (value || "").toUpperCase();
  const swatch = (color, label, selected) => (
    <button
      key={label}
      type="button"
      onClick={() => onChange(color)}
      aria-pressed={selected}
      title={label}
      className={`relative w-9 h-9 rounded-full border-2 ${selected ? "border-ink" : "border-transparent"} ring-1 ring-line`}
      style={{ background: color || profileColor || "#1C2442" }}
    >
      <span className="sr-only">{label}</span>
      {selected && <Check className="absolute inset-0 m-auto w-4 h-4 text-white" aria-hidden="true" />}
    </button>
  );
  return (
    <div>
      <p className="m-0 mb-2 font-bold" id={`${id}-label`}>Accent colour</p>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-labelledby={`${id}-label`}>
        {swatch("", profileColor ? "Your brand colour" : "Default", !current)}
        {PRESETS.map(([c, label]) => swatch(c, label, current === c))}
        <label className="inline-flex items-center gap-2 min-h-[36px] px-2.5 rounded-lg bg-desk text-sm font-bold cursor-pointer hover:bg-desk-deep">
          <input
            id={id}
            type="color"
            value={current || profileColor || "#1C2442"}
            onChange={(e) => onChange(e.target.value.toUpperCase())}
            className="w-6 h-6 p-0 border-0 bg-transparent cursor-pointer"
          />
          Custom
        </label>
      </div>
    </div>
  );
}
