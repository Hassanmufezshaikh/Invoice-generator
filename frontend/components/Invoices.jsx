"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, Sparkles, FilePlus2, CheckCircle2, MoreHorizontal, Eye, Pencil, Copy, Trash2, X } from "lucide-react";
import AiInvoiceModal from "@/components/AiInvoiceModal";
import DueChip from "@/components/DueChip";
import { invoicesStyles as s } from "@/assets/dummyStyles";
import { API_BASE, apiFetch } from "@/lib/api";
import { setNavState } from "@/lib/navState";
import { addDaysISO, daysFromToday, formatDate, formatMoney, isOutstanding, todayISO } from "@/lib/format";
import { aiFieldsFrom, normalizeClient } from "@/lib/invoice";
import { invoiceKey, useInvoiceActions } from "@/lib/useInvoiceActions";
import { useToast } from "@/components/fx/Toaster";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "outstanding", label: "Waiting for payment" },
  { key: "late", label: "Late" },
  { key: "paid", label: "Paid" },
  { key: "draft", label: "Drafts" },
];

const SORTS = [
  { key: "newest", label: "Newest first" },
  { key: "due", label: "Due soonest" },
  { key: "amount", label: "Largest amount" },
  { key: "client", label: "Client A to Z" },
];

function amountOf(inv) {
  return Number(inv.total ?? inv.amount ?? (inv.subtotal !== undefined ? inv.subtotal + (inv.tax ?? 0) : 0)) || 0;
}

function isLate(inv) {
  const st = String(inv.status || "").toLowerCase();
  if (st === "overdue") return true;
  return st === "unpaid" && (daysFromToday(inv.dueDate) ?? 0) < 0;
}

function matchesFilter(inv, filter) {
  const st = String(inv.status || "").toLowerCase();
  if (filter === "outstanding") return isOutstanding(inv);
  if (filter === "late") return isLate(inv);
  if (filter === "paid") return st === "paid";
  if (filter === "draft") return st === "draft";
  return true;
}

function sortInvoices(arr, key) {
  const by = {
    newest: (a, b) => Date.parse(b.createdAt || b.issueDate || 0) - Date.parse(a.createdAt || a.issueDate || 0),
    due: (a, b) => (Date.parse(a.dueDate) || Infinity) - (Date.parse(b.dueDate) || Infinity),
    amount: (a, b) => amountOf(b) - amountOf(a),
    client: (a, b) => normalizeClient(a.client).name.localeCompare(normalizeClient(b.client).name),
  }[key];
  return by ? [...arr].sort(by) : arr;
}

function InvoicesInner() {
  const router = useRouter();
  const params = useSearchParams();
  const toast = useToast();

  const [invoices, setInvoices] = useState([]);
  const [hidden, setHidden] = useState(() => new Set()); // deleted, waiting out the Undo
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [perPage, setPerPage] = useState(12);
  const [page, setPage] = useState(1);
  const [menuFor, setMenuFor] = useState(null);
  const [justPaid, setJustPaid] = useState(null);

  const [aiOpen, setAiOpen] = useState(() => params?.get("ai") === "1");

  const fetchInvoices = useCallback(async () => {
    try {
      const res = await apiFetch(`${API_BASE}/api/invoices`, { headers: { Accept: "application/json" } });
      if (res.status === 401) {
        router.push("/login?from=/app/invoices");
        return;
      }
      if (!res.ok) throw new Error();
      const json = await res.json().catch(() => null);
      setInvoices(Array.isArray(json?.data) ? json.data : []);
      setError("");
    } catch {
      setError("We couldn't load your invoices. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    // The fetch resolves later; state is only set in its callbacks.
    let cancelled = false;
    Promise.resolve().then(() => !cancelled && fetchInvoices());
    const onChanged = () => fetchInvoices();
    window.addEventListener("invoices:changed", onChanged);
    return () => {
      cancelled = true;
      window.removeEventListener("invoices:changed", onChanged);
    };
  }, [fetchInvoices]);

  // Drop ?ai=1 once the modal is open, so a reload doesn't reopen it.
  useEffect(() => {
    if (params?.get("ai") === "1") router.replace("/app/invoices");
  }, [params, router]);

  // Close the row menu on outside click / Escape.
  useEffect(() => {
    if (!menuFor) return undefined;
    const close = (e) => {
      if (e.type === "keydown" && e.key !== "Escape") return;
      if (e.type === "mousedown" && e.target.closest?.("[data-row-menu]")) return;
      setMenuFor(null);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [menuFor]);

  const { setStatus, deleteWithUndo } = useInvoiceActions({ onChange: fetchInvoices });

  const visible = useMemo(() => invoices.filter((inv) => !hidden.has(invoiceKey(inv))), [invoices, hidden]);

  const counts = useMemo(() => Object.fromEntries(FILTERS.map((f) => [f.key, visible.filter((i) => matchesFilter(i, f.key)).length])), [visible]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const fromD = from ? Date.parse(from) : null;
    const toD = to ? Date.parse(to) + 86399999 : null;
    const arr = visible.filter((inv) => {
      if (!matchesFilter(inv, filter)) return false;
      if (q) {
        const c = normalizeClient(inv.client);
        const hay = [c.name, c.email, inv.invoiceNumber].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      const d = Date.parse(inv.issueDate || inv.createdAt || "");
      if (fromD && !(d >= fromD)) return false;
      if (toD && !(d <= toD)) return false;
      return true;
    });
    return sortInvoices(arr, sort);
  }, [visible, search, filter, from, to, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const safePage = Math.min(page, totalPages);
  const pageData = filtered.slice((safePage - 1) * perPage, safePage * perPage);
  const filtersOn = search || filter !== "all" || from || to;

  const resetFilters = () => {
    setSearch("");
    setFilter("all");
    setFrom("");
    setTo("");
    setPage(1);
  };

  const patchLocal = (inv, status) => setInvoices((list) => list.map((x) => (invoiceKey(x) === invoiceKey(inv) ? { ...x, status } : x)));

  function markPaid(inv, e) {
    const r = e?.currentTarget?.getBoundingClientRect();
    setJustPaid(invoiceKey(inv));
    setStatus(inv, "paid", { apply: (st) => patchLocal(inv, st), point: r ? { x: r.left + r.width / 2, y: r.top } : undefined });
  }

  function remove(inv) {
    setMenuFor(null);
    deleteWithUndo(inv, {
      hide: (on) =>
        setHidden((set) => {
          const next = new Set(set);
          if (on) next.add(invoiceKey(inv));
          else next.delete(invoiceKey(inv));
          return next;
        }),
    });
  }

  function billAgain(inv) {
    setMenuFor(null);
    const issue = todayISO();
    const term = (() => {
      const d = Math.round((Date.parse(inv.dueDate) - Date.parse(inv.issueDate)) / 86400000);
      return Number.isFinite(d) && d > 0 ? d : 14;
    })();
    setNavState("new", {
      client: normalizeClient(inv.client),
      items: (inv.items || []).map((it) => ({ description: it.description, qty: it.qty, unitPrice: it.unitPrice })),
      currency: inv.currency,
      taxPercent: inv.taxPercent,
      notes: inv.notes || "",
      issueDate: issue,
      dueDate: addDaysISO(issue, term),
      status: "draft",
    });
    toast({ message: `Copied ${inv.invoiceNumber} with fresh dates.`, tone: "info", duration: 3000 });
    router.push("/app/create-invoice");
  }

  const href = (inv) => `/app/invoices/${encodeURIComponent(inv.invoiceNumber || inv._id)}`;

  // AI: generate -> save -> open the editor with the AI-filled fields highlighted.
  async function handleGenerateFromAI(rawText) {
    const aiRes = await apiFetch(`${API_BASE}/api/ai/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: rawText }),
    });
    const bodyJson = await aiRes.json().catch(() => null);
    if (!aiRes.ok) {
      const msg = [bodyJson?.message, bodyJson?.detail].filter(Boolean).join(" ") || `The AI couldn't make an invoice (error ${aiRes.status}).`;
      if (aiRes.status === 429 || /quota|exhausted|resource_exhausted/i.test(msg)) throw new Error(`AI provider quota/exhausted: ${msg}`);
      throw new Error(msg);
    }
    const aiInvoice = bodyJson?.data || bodyJson;
    if (!aiInvoice || typeof aiInvoice !== "object") throw new Error("The AI didn't return an invoice. Try describing the work again.");

    // Let the server assign a unique invoice number; an AI-made one can collide (409).
    const { invoiceNumber: _ignored, ...invoiceToSave } = aiInvoice;
    const createRes = await apiFetch(`${API_BASE}/api/invoices`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(invoiceToSave),
    });
    const createJson = await createRes.json().catch(() => null);
    if (!createRes.ok) throw new Error(`Couldn't save the AI invoice: ${createJson?.message || `error ${createRes.status}`}`);

    const saved = createJson?.data || {};
    try {
      localStorage.setItem("pti_tried_ai", "true"); // ticks the welcome checklist
    } catch {
      /* ignore */
    }
    const key = saved.invoiceNumber || saved._id;
    setNavState(key, { ...saved, _ai: { fields: aiFieldsFrom(aiInvoice), source: rawText } });
    setAiOpen(false);
    router.push(`/app/invoices/${encodeURIComponent(key)}/edit`);
  }

  return (
    <div>
      <div className={s.header}>
        <div>
          <h1 className={s.title}>Invoices</h1>
          <p className={s.subtitle}>
            {visible.length
              ? `${visible.length} invoice${visible.length === 1 ? "" : "s"}, ${counts.outstanding} waiting for payment`
              : "Everything you've billed, in one place."}
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setAiOpen(true)} className={s.secondaryButton}>
            <Sparkles className="w-4 h-4 text-ultra" aria-hidden="true" /> Create with AI
          </button>
          <Link href="/app/create-invoice" className={s.primaryButton}>
            <FilePlus2 className="w-4 h-4" aria-hidden="true" /> New invoice
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className={s.toolbar}>
        <div className={s.chips} role="group" aria-label="Show">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              aria-pressed={filter === f.key}
              onClick={() => {
                setFilter(f.key);
                setPage(1);
              }}
              className={`${s.chip} ${filter === f.key ? s.chipOn : s.chipOff}`}
            >
              {f.label}
              <span className={s.chipCount}>{counts[f.key] ?? 0}</span>
            </button>
          ))}
        </div>
        <div className={s.toolbarRow}>
          <div className={s.searchWrap}>
            <Search className="w-4 h-4 text-ink-soft absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by client or number"
              className={s.searchInput}
              aria-label="Search invoices by client or number"
            />
          </div>
          <label className={s.inlineField}>
            <span className="sr-only">Sort</span>
            <select value={sort} onChange={(e) => setSort(e.target.value)} className={s.select} aria-label="Sort invoices">
              {SORTS.map((o) => (
                <option key={o.key} value={o.key}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <div className={s.dateRange}>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={s.dateInput} aria-label="Issued from" />
            <span className="text-ink-soft text-sm">to</span>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={s.dateInput} aria-label="Issued until" />
          </div>
          {filtersOn && (
            <button type="button" onClick={resetFilters} className={s.clearButton}>
              <X className="w-4 h-4" aria-hidden="true" /> Clear
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className={s.error} role="alert">
          <p className="m-0">{error}</p>
          <button type="button" onClick={fetchInvoices} className={s.secondaryButton}>
            Try again
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex flex-col gap-2" aria-busy="true">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="paper h-[76px] animate-pulse" />
          ))}
        </div>
      ) : visible.length === 0 && !error ? (
        <EmptyState onAi={() => setAiOpen(true)} />
      ) : filtered.length === 0 ? (
        <div className="paper p-10 text-center">
          <p className="m-0 text-lg font-bold">No invoices match.</p>
          <p className="m-0 mt-1 text-ink-soft">Try another search, or clear the filters.</p>
          <button type="button" onClick={resetFilters} className={`${s.secondaryButton} mt-5`}>
            Clear filters
          </button>
        </div>
      ) : (
        <ul className="list-none m-0 p-0 flex flex-col gap-2" aria-label="Invoices">
          {pageData.map((inv) => {
            const c = normalizeClient(inv.client);
            const key = invoiceKey(inv);
            const outstanding = isOutstanding(inv) || String(inv.status).toLowerCase() === "draft";
            return (
              <li key={key} className={s.row}>
                <Link href={href(inv)} className={s.rowMain}>
                  <span className={s.avatar} aria-hidden="true">
                    {(c.name || "?").charAt(0).toUpperCase()}
                  </span>
                  <span className="min-w-0">
                    <span className={s.client}>{c.name || "No client name"}</span>
                    <span className={s.meta}>
                      {inv.invoiceNumber}
                      {inv.issueDate ? `, issued ${formatDate(inv.issueDate, { day: "numeric", month: "short" })}` : ""}
                    </span>
                  </span>
                </Link>
                <span className={s.rowDue}>
                  <DueChip dueDate={inv.dueDate} status={inv.status} className={justPaid === key && String(inv.status) === "paid" ? "stamp-thump" : ""} />
                </span>
                <span className={s.amount}>{formatMoney(amountOf(inv), inv.currency)}</span>
                <span className={s.rowActions}>
                  {outstanding && String(inv.status).toLowerCase() !== "draft" ? (
                    <button
                      type="button"
                      onClick={(e) => markPaid(inv, e)}
                      className={s.paidButton}
                      aria-label={`Mark ${inv.invoiceNumber} paid`}
                      title="Mark paid"
                    >
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      <span className="hidden xl:inline" aria-hidden="true">Mark paid</span>
                    </button>
                  ) : (
                    <span className="hidden lg:block w-10 xl:w-[118px]" />
                  )}
                  <span className="relative" data-row-menu>
                    <button
                      type="button"
                      onClick={() => setMenuFor(menuFor === key ? null : key)}
                      aria-expanded={menuFor === key}
                      aria-haspopup="menu"
                      aria-label={`More for ${inv.invoiceNumber}`}
                      className={s.iconButton}
                    >
                      <MoreHorizontal className="w-5 h-5" aria-hidden="true" />
                    </button>
                    {menuFor === key && (
                      <span role="menu" className={s.menu}>
                        <Link role="menuitem" href={href(inv)} className={s.menuItem}>
                          <Eye className="w-4 h-4" aria-hidden="true" /> Open
                        </Link>
                        <Link role="menuitem" href={`/app/invoices/${encodeURIComponent(inv.invoiceNumber || inv._id)}/edit`} className={s.menuItem}>
                          <Pencil className="w-4 h-4" aria-hidden="true" /> Edit
                        </Link>
                        <button role="menuitem" type="button" onClick={() => billAgain(inv)} className={s.menuItem}>
                          <Copy className="w-4 h-4" aria-hidden="true" /> Bill again
                        </button>
                        <button role="menuitem" type="button" onClick={() => remove(inv)} className={`${s.menuItem} text-stamp-late-ink`}>
                          <Trash2 className="w-4 h-4" aria-hidden="true" /> Delete
                        </button>
                      </span>
                    )}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {filtered.length > 0 && (
        <div className={s.pager}>
          <label className="flex items-center gap-2 text-sm text-ink-soft">
            Show
            <select
              value={perPage}
              onChange={(e) => {
                setPerPage(Number(e.target.value));
                setPage(1);
              }}
              className={s.select}
            >
              {[6, 12, 24, 48].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
            per page
          </label>
          {totalPages > 1 && (
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setPage(safePage - 1)} disabled={safePage === 1} className={s.secondaryButton}>
                Previous
              </button>
              <span className="text-sm text-ink-soft tabular">
                Page {safePage} of {totalPages}
              </span>
              <button type="button" onClick={() => setPage(safePage + 1)} disabled={safePage === totalPages} className={s.secondaryButton}>
                Next
              </button>
            </div>
          )}
        </div>
      )}

      <AiInvoiceModal open={aiOpen} onClose={() => setAiOpen(false)} onGenerate={handleGenerateFromAI} />
    </div>
  );
}

function EmptyState({ onAi }) {
  return (
    <div className="paper px-6 py-12 sm:p-14 grid gap-10 md:grid-cols-[1fr_260px] items-center">
      <div>
        <h2 className="m-0 font-display font-extrabold text-3xl">Your first invoice is a sentence away</h2>
        <p className="m-0 mt-3 text-ink-soft text-lg max-w-[46ch]">
          Describe a job and the AI fills in the invoice for you, or start from a blank page if you prefer.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <button type="button" onClick={onAi} className={s.primaryButton}>
            <Sparkles className="w-4 h-4" aria-hidden="true" /> Describe a job
          </button>
          <Link href="/app/create-invoice" className={s.secondaryButton}>
            Start blank
          </Link>
        </div>
      </div>
      <div className="hidden md:block rotate-[2deg]" aria-hidden="true">
        <div className="paper p-5 border border-dashed border-line shadow-none">
          <div className="h-2 w-16 rounded bg-ink/80" />
          <div className="mt-5 space-y-3">
            {[90, 70, 80].map((w) => (
              <div key={w} className="flex justify-between gap-3">
                <div className="h-2 rounded bg-desk-deep" style={{ width: `${w}%` }} />
                <div className="h-2 w-8 rounded bg-desk-deep" />
              </div>
            ))}
          </div>
          <div className="mt-6 h-3 w-20 ml-auto rounded bg-highlighter" />
        </div>
      </div>
    </div>
  );
}

export default function InvoicesPage() {
  return (
    <Suspense fallback={null}>
      <InvoicesInner />
    </Suspense>
  );
}
