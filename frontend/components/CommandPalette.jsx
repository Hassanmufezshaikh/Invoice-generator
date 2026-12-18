"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  LayoutDashboard,
  FileText,
  FilePlus2,
  Building2,
  Sparkles,
  CheckCircle2,
  UserRound,
  CornerDownLeft,
} from "lucide-react";
import { API_BASE, apiFetch } from "@/lib/api";
import { setNavState } from "@/lib/navState";
import { dueInfo, formatMoney, isOutstanding } from "@/lib/format";
import { useToast } from "@/components/fx/Toaster";
import { play } from "@/lib/sound";
import { celebrateFirstPaid } from "@/components/fx/confetti";

// Ctrl/⌘ + K anywhere in the app: jump to pages, invoices and clients, start
// a new invoice (blank, with AI, or for a past client) or mark an invoice paid.
export default function CommandPalette({ open, onOpenChange }) {
  const router = useRouter();
  const toast = useToast();
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [invoices, setInvoices] = useState([]);
  const [clients, setClients] = useState([]);
  const [loaded, setLoaded] = useState(false);

  // Global shortcut.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  // Start fresh each time it opens (state adjusted during render), then load.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setQuery("");
      setActive(0);
    }
  }

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    const getJson = (path) =>
      apiFetch(`${API_BASE}${path}`)
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);
    Promise.all([getJson("/api/invoices"), getJson("/api/invoices/clients")]).then(([inv, cl]) => {
      if (cancelled) return;
      setInvoices(Array.isArray(inv?.data) ? inv.data : []);
      setClients(Array.isArray(cl?.data) ? cl.data : []);
      setLoaded(true);
    });
    const id = requestAnimationFrame(() => inputRef.current?.focus());
    return () => {
      cancelled = true;
      cancelAnimationFrame(id);
    };
  }, [open]);

  const close = useCallback(() => onOpenChange(false), [onOpenChange]);
  const go = useCallback(
    (href) => {
      close();
      router.push(href);
    },
    [close, router]
  );

  const markPaid = useCallback(
    async (inv) => {
      close();
      try {
        const res = await apiFetch(`${API_BASE}/api/invoices/${encodeURIComponent(inv._id)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "paid" }),
        });
        if (!res.ok) throw new Error();
        play("pop");
        celebrateFirstPaid();
        toast({ message: `${inv.invoiceNumber} marked paid`, tone: "success" });
        window.dispatchEvent(new CustomEvent("invoices:changed"));
      } catch {
        toast({ message: `Couldn't mark ${inv.invoiceNumber} paid. Try again from the invoice.`, tone: "error" });
      }
    },
    [close, toast]
  );

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const match = (...texts) => !q || texts.some((t) => String(t || "").toLowerCase().includes(q));

    const pages = [
      { id: "p-dash", group: "Go to", label: "Dashboard", Icon: LayoutDashboard, run: () => go("/app/dashboard") },
      { id: "p-inv", group: "Go to", label: "Invoices", Icon: FileText, run: () => go("/app/invoices") },
      { id: "p-biz", group: "Go to", label: "Business profile", Icon: Building2, run: () => go("/app/business") },
      { id: "a-new", group: "Create", label: "New invoice", Icon: FilePlus2, run: () => go("/app/create-invoice") },
      { id: "a-ai", group: "Create", label: "Create an invoice with AI", Icon: Sparkles, run: () => go("/app/invoices?ai=1") },
    ].filter((i) => match(i.label, i.group));

    const invs = invoices
      .filter((inv) => match(inv.invoiceNumber, inv.client?.name, inv.client?.email))
      .slice(0, 6)
      .flatMap((inv) => {
        const due = dueInfo(inv.dueDate, inv.status);
        const open1 = {
          id: `i-${inv._id}`,
          group: "Invoices",
          label: `${inv.invoiceNumber}${inv.client?.name ? ` for ${inv.client.name}` : ""}`,
          hint: `${formatMoney(inv.total, inv.currency)} · ${due.label}`,
          Icon: FileText,
          run: () => go(`/app/invoices/${encodeURIComponent(inv.invoiceNumber || inv._id)}`),
        };
        const pay = isOutstanding(inv)
          ? [
              {
                id: `m-${inv._id}`,
                group: "Invoices",
                label: `Mark ${inv.invoiceNumber} paid`,
                hint: formatMoney(inv.total, inv.currency),
                Icon: CheckCircle2,
                run: () => markPaid(inv),
              },
            ]
          : [];
        return [open1, ...pay];
      });

    const cls = q
      ? clients
          .filter((c) => match(c.name, c.email))
          .slice(0, 4)
          .map((c) => ({
            id: `c-${c.name}`,
            group: "Clients",
            label: `New invoice for ${c.name}`,
            hint: c.email || `${c.invoiceCount} invoice${c.invoiceCount === 1 ? "" : "s"}`,
            Icon: UserRound,
            run: () => {
              setNavState("new", { client: { name: c.name, email: c.email, address: c.address, phone: c.phone } });
              go("/app/create-invoice");
            },
          }))
      : [];

    return [...pages, ...invs, ...cls];
  }, [query, invoices, clients, go, markPaid]);

  const safeActive = Math.min(active, Math.max(0, items.length - 1));

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${safeActive}"]`)?.scrollIntoView({ block: "nearest" });
  }, [safeActive]);

  if (!open) return null;

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (items.length ? (Math.min(a, items.length - 1) + 1) % items.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (items.length ? (Math.min(a, items.length - 1) - 1 + items.length) % items.length : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      items[safeActive]?.run();
    } else if (e.key === "Escape") {
      e.preventDefault();
      close();
    }
  };

  let lastGroup = null;

  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center px-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Search and jump">
      <div className="absolute inset-0 bg-ink/40" onClick={close} />
      <div className="pop-in relative w-full max-w-[560px] bg-paper rounded-2xl shadow-lift overflow-hidden" onKeyDown={onKeyDown}>
        <div className="flex items-center gap-3 px-4 border-b border-line">
          <Search className="w-5 h-5 text-ink-soft shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            placeholder="Search invoices, clients or pages"
            className="flex-1 h-14 bg-transparent outline-none text-[16px] placeholder:text-ink-soft"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={items[safeActive] ? `palette-${items[safeActive].id}` : undefined}
            aria-label="Search invoices, clients or pages"
          />
          <kbd className="text-[11px] font-bold text-ink-soft border border-line rounded-md px-1.5 py-0.5">Esc</kbd>
        </div>
        <ul id="palette-list" ref={listRef} role="listbox" className="max-h-[52vh] overflow-y-auto p-2 m-0 list-none">
          {items.length === 0 && (
            <li className="px-3 py-8 text-center text-ink-soft">
              {loaded ? `Nothing matches "${query}". Try a client name or an invoice number.` : "Loading…"}
            </li>
          )}
          {items.map((item, index) => {
            const header = item.group !== lastGroup ? item.group : null;
            lastGroup = item.group;
            const isActive = index === safeActive;
            const { Icon } = item;
            return (
              <li key={item.id} role="presentation">
                {header && <p className="m-0 px-3 pt-3 pb-1 text-xs font-bold text-ink-soft">{header}</p>}
                <div
                  id={`palette-${item.id}`}
                  role="option"
                  aria-selected={isActive}
                  data-index={index}
                  onMouseMove={() => setActive(index)}
                  onClick={() => item.run()}
                  className={`flex items-center gap-3 min-h-[44px] px-3 rounded-xl cursor-pointer ${isActive ? "bg-ultra-soft text-ink" : "text-ink"}`}
                >
                  <Icon className={`w-[18px] h-[18px] shrink-0 ${isActive ? "text-ultra" : "text-ink-soft"}`} aria-hidden="true" />
                  <span className="flex-1 min-w-0 truncate font-bold text-[15px]">{item.label}</span>
                  {item.hint && <span className="text-xs text-ink-soft truncate max-w-[45%] tabular">{item.hint}</span>}
                  {isActive && <CornerDownLeft className="w-4 h-4 text-ultra shrink-0" aria-hidden="true" />}
                </div>
              </li>
            );
          })}
        </ul>
        <p className="m-0 px-4 py-2.5 border-t border-line text-xs text-ink-soft">↑ ↓ to move, Enter to choose, Esc to close</p>
      </div>
    </div>
  );
}
