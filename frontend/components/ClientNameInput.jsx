"use client";

import { useEffect, useId, useState } from "react";
import { API_BASE, apiFetch } from "@/lib/api";

// Client name field that suggests past clients (from GET /api/invoices/clients).
// Picking one hands the whole client to onPick so email, address and phone fill in.
export default function ClientNameInput({ id, value, onChange, onPick, className = "" }) {
  const listId = useId();
  const [clients, setClients] = useState([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  useEffect(() => {
    let cancelled = false;
    apiFetch(`${API_BASE}/api/invoices/clients`, { headers: { Accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .then((json) => {
        if (!cancelled && Array.isArray(json?.data)) setClients(json.data);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const q = value.trim().toLowerCase();
  const matches = clients
    .filter((c) => (q ? c.name.toLowerCase().includes(q) || (c.email || "").toLowerCase().includes(q) : true))
    .filter((c) => c.name.toLowerCase() !== q)
    .slice(0, 6);
  const show = open && matches.length > 0;
  const safeActive = Math.min(active, Math.max(0, matches.length - 1));

  const pick = (c) => {
    onPick(c);
    setOpen(false);
  };

  return (
    <div className="relative">
      <input
        id={id}
        value={value}
        autoComplete="off"
        placeholder={clients.length ? "Start typing, or pick a past client" : "e.g. Acme Corp"}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (!show) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((safeActive + 1) % matches.length);
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((safeActive - 1 + matches.length) % matches.length);
          } else if (e.key === "Enter") {
            e.preventDefault();
            pick(matches[safeActive]);
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={show}
        aria-controls={listId}
        aria-activedescendant={show ? `${listId}-${safeActive}` : undefined}
        className={className}
      />
      {show && (
        <ul id={listId} role="listbox" aria-label="Past clients" className="pop-in absolute z-30 left-0 right-0 mt-1.5 p-1.5 m-0 list-none bg-paper rounded-xl shadow-lift border border-line max-h-72 overflow-auto">
          {matches.map((c, i) => (
            <li
              key={c.name}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === safeActive}
              // mousedown, not click: it fires before the input's blur closes the list
              onMouseDown={(e) => {
                e.preventDefault();
                pick(c);
              }}
              onMouseMove={() => setActive(i)}
              className={`px-3 py-2 rounded-lg cursor-pointer ${i === safeActive ? "bg-ultra-soft" : ""}`}
            >
              <p className="m-0 font-bold">{c.name}</p>
              <p className="m-0 text-sm text-ink-soft truncate">
                {[c.email, `${c.invoiceCount} invoice${c.invoiceCount === 1 ? "" : "s"}`].filter(Boolean).join(", ")}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
