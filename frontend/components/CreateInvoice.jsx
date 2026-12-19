"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Eye, Save, Plus, Minus, Trash2, GripVertical, Upload, ImageOff, Sparkles, ChevronDown } from "lucide-react";
import { API_BASE, apiFetch } from "@/lib/api";
import { getNavState, setNavState } from "@/lib/navState";
import { resolveImageUrl } from "@/lib/images";
import { formatMoney, todayISO, addDaysISO, CURRENCIES, currencySymbol } from "@/lib/format";
import {
  computeTotals,
  DECIMAL_INPUT,
  toNumericItems,
  toNumericTax,
  uid,
  normalizeClient,
  normalizeProfile,
  paperData,
} from "@/lib/invoice";
import { play } from "@/lib/sound";
import { useToast } from "@/components/fx/Toaster";
import InvoicePaper from "@/components/paper/InvoicePaper";
import ClientNameInput from "@/components/ClientNameInput";
import AccentPicker from "@/components/AccentPicker";
import { createInvoiceStyles as s } from "@/assets/dummyStyles";

/* ---------- local fallback storage (used when the server can't be reached) ---------- */
function getStoredInvoices() {
  try {
    return JSON.parse(localStorage.getItem("invoices_v1") || "[]") || [];
  } catch {
    return [];
  }
}
function saveStoredInvoices(arr) {
  try {
    localStorage.setItem("invoices_v1", JSON.stringify(arr));
  } catch {
    /* ignore */
  }
}

const STATUSES = [
  { value: "draft", label: "Draft" },
  { value: "unpaid", label: "Unpaid" },
  { value: "paid", label: "Paid" },
  { value: "overdue", label: "Overdue" },
];

function blankItem() {
  return { id: uid(), description: "", qty: 1, unitPrice: 0 };
}

function buildDefaultInvoice() {
  return {
    id: uid(), // local id until the server assigns one
    invoiceNumber: "",
    issueDate: todayISO(),
    dueDate: addDaysISO(todayISO(), 14),
    fromBusinessName: "",
    fromEmail: "",
    fromAddress: "",
    fromPhone: "",
    fromTaxId: "",
    client: { name: "", email: "", address: "", phone: "", taxId: "" },
    items: [{ ...blankItem(), description: "" }],
    currency: "USD",
    status: "draft",
    stampDataUrl: null,
    signatureDataUrl: null,
    logoDataUrl: null,
    signatureName: "",
    signatureTitle: "",
    taxPercent: undefined, // unset, so the business profile default can fill it
    notes: "",
    brandColor: "", // "" = the profile's brand colour
  };
}

// Image fields arrive under several legacy names; settle them on *DataUrl.
function withImages(base, src = base) {
  return {
    ...base,
    logoDataUrl: resolveImageUrl(src.logoDataUrl ?? src.logoUrl ?? src.logo) || null,
    stampDataUrl: resolveImageUrl(src.stampDataUrl ?? src.stampUrl ?? src.stamp) || null,
    signatureDataUrl: resolveImageUrl(src.signatureDataUrl ?? src.signatureUrl ?? src.signature) || null,
  };
}

// An Indian business (Udyam number or a GSTIN-shaped tax id) bills in rupees by default.
const GSTIN = /^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/i;
function looksIndian(p) {
  return Boolean(p && (p.udyamNumber || GSTIN.test(String(p.taxId || "").trim())));
}

// Fill whatever the invoice leaves empty from the business profile.
function mergeProfile(inv, p) {
  if (!p) return inv;
  const empty = (v) => !v || String(v).trim() === "";
  return {
    ...inv,
    fromBusinessName: empty(inv.fromBusinessName) ? p.businessName : inv.fromBusinessName,
    fromEmail: empty(inv.fromEmail) ? p.email : inv.fromEmail,
    fromAddress: empty(inv.fromAddress) ? p.address : inv.fromAddress,
    fromPhone: empty(inv.fromPhone) ? p.phone : inv.fromPhone,
    fromTaxId: empty(inv.fromTaxId) ? p.taxId : inv.fromTaxId,
    logoDataUrl: inv.logoDataUrl || p.logoUrl || null,
    stampDataUrl: inv.stampDataUrl || p.stampUrl || null,
    signatureDataUrl: inv.signatureDataUrl || p.signatureUrl || null,
    signatureName: inv.signatureName || p.signatureName || "",
    signatureTitle: inv.signatureTitle || p.signatureTitle || "",
    taxPercent: inv.taxPercent !== undefined && inv.taxPercent !== null ? inv.taxPercent : p.defaultTaxPercent,
  };
}

async function fetchJson(url) {
  try {
    const res = await apiFetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) return null;
    return await res.json().catch(() => null);
  } catch {
    return null;
  }
}

async function generateInvoiceNumber() {
  const datePart = todayISO().replace(/-/g, "");
  const local = getStoredInvoices();
  for (let i = 0; i < 10; i++) {
    const candidate = `INV-${datePart}-${Math.floor(Math.random() * 9000) + 1000}`;
    if (local.some((x) => x && x.invoiceNumber === candidate)) continue;
    const json = await fetchJson(`${API_BASE}/api/invoices?invoiceNumber=${encodeURIComponent(candidate)}`);
    const data = json?.data ?? [];
    if (!Array.isArray(data) || data.length === 0) return candidate;
  }
  return `INV-${datePart}-${uid().slice(0, 4)}`;
}

/* ---------- Create / edit invoice ---------- */
export default function CreateInvoice() {
  const router = useRouter();
  const { id } = useParams() || {};
  const isEditing = Boolean(id && id !== "new");
  const toast = useToast();

  const [invoice, setInvoice] = useState(() => buildDefaultInvoice());
  const [profile, setProfile] = useState(null);
  const [ready, setReady] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [saving, setSaving] = useState(false);
  const [ai, setAi] = useState({ fields: {}, source: "" });
  const [reveal, setReveal] = useState(false);
  const [stampKey, setStampKey] = useState(0);

  const descRefs = useRef(new Map());
  const pendingFocus = useRef(null);
  const dragFrom = useRef(null);

  /* ---------- load: handoff, server, local fallback; then the profile fills gaps ---------- */
  useEffect(() => {
    let cancelled = false;
    async function prepare() {
      const handoff = getNavState(isEditing ? id : "new");
      const profileJson = await fetchJson(`${API_BASE}/api/businessProfile/me`);
      const p = normalizeProfile(profileJson?.data ?? null);

      let base = null;
      let aiState = { fields: {}, source: "" };
      if (handoff) {
        const { _ai, ...rest } = handoff;
        base = withImages({ ...buildDefaultInvoice(), ...rest, client: normalizeClient(rest.client) });
        if (_ai) aiState = { fields: _ai.fields || {}, source: _ai.source || "" };
      } else if (isEditing) {
        const json = await fetchJson(`${API_BASE}/api/invoices/${encodeURIComponent(id)}`);
        const data = json?.data ?? null;
        if (data) {
          base = withImages({ ...buildDefaultInvoice(), ...data, id: data._id ?? data.id, client: normalizeClient(data.client) }, data);
        } else {
          const found = getStoredInvoices().find((x) => x && (x.id === id || x._id === id || x.invoiceNumber === id));
          if (found) base = withImages({ ...buildDefaultInvoice(), ...found, client: normalizeClient(found.client) });
        }
      } else {
        base = buildDefaultInvoice();
      }
      if (cancelled) return;
      if (!base) {
        setNotFound(true);
        setReady(true);
        return;
      }
      if (!Array.isArray(base.items) || base.items.length === 0) base.items = [blankItem()];
      base.items = base.items.map((it) => ({ ...it, id: it.id || it._id || uid() }));
      if (!isEditing && !base.invoiceNumber) base.invoiceNumber = await generateInvoiceNumber();
      if (cancelled) return;

      if (!isEditing && !handoff?.currency && looksIndian(p)) base.currency = "INR";

      setProfile(p);
      setInvoice(mergeProfile(base, p));
      setAi(aiState);
      setReveal(Object.keys(aiState.fields).length > 0);
      setReady(true);
    }
    prepare();
    return () => {
      cancelled = true;
    };
  }, [id, isEditing]);

  // The write-in reveal plays once; turn it off so rows added later don't replay it.
  useEffect(() => {
    if (!reveal) return undefined;
    const t = setTimeout(() => setReveal(false), 2200);
    return () => clearTimeout(t);
  }, [reveal]);

  // Focus the description of a row we just added or moved to.
  useEffect(() => {
    const target = pendingFocus.current;
    if (!target) return;
    pendingFocus.current = null;
    descRefs.current.get(target)?.focus();
  }, [invoice.items]);

  /* ---------- editing helpers ---------- */
  const clearAi = useCallback((key) => {
    setAi((a) => {
      if (!a.fields[key]) return a;
      const fields = { ...a.fields };
      delete fields[key];
      return { ...a, fields };
    });
  }, []);

  const setField = (field, value) => {
    setInvoice((inv) => ({ ...inv, [field]: value }));
    clearAi(field);
  };
  const setClient = (field, value) => {
    setInvoice((inv) => ({ ...inv, client: { ...(inv.client || {}), [field]: value } }));
    clearAi(`client.${field}`);
  };
  const pickClient = (c) => {
    setInvoice((inv) => ({
      ...inv,
      client: { name: c.name || "", email: c.email || "", address: c.address || "", phone: c.phone || "", taxId: c.taxId || "" },
    }));
    ["name", "email", "address", "phone", "taxId"].forEach((k) => clearAi(`client.${k}`));
    toast({ message: `Filled in ${c.name}'s details from a past invoice.`, tone: "info", duration: 3000 });
  };

  const setItems = (fn) => {
    setInvoice((inv) => ({ ...inv, items: fn(inv.items || []) }));
    clearAi("items");
  };
  const updateItem = (idx, key, value) => {
    setItems((arr) => {
      if (key !== "description") {
        const text = String(value).trim();
        if (!DECIMAL_INPUT.test(text)) return arr; // ignore invalid keystrokes
        value = text;
      }
      return arr.map((it, i) => (i === idx ? { ...it, [key]: value } : it));
    });
  };
  const stepQty = (idx, delta) => {
    setItems((arr) =>
      arr.map((it, i) => (i === idx ? { ...it, qty: String(Math.max(0, Math.round((Number(it.qty) || 0) + delta))) } : it))
    );
  };
  const addItem = (afterIdx) => {
    const it = blankItem();
    pendingFocus.current = it.id;
    setItems((arr) => {
      const at = afterIdx === undefined ? arr.length : afterIdx + 1;
      return [...arr.slice(0, at), it, ...arr.slice(at)];
    });
  };
  const removeItem = (idx) => {
    const removed = invoice.items[idx];
    setItems((arr) => arr.filter((_, i) => i !== idx));
    toast({
      message: `Removed “${removed?.description || "line"}”.`,
      tone: "info",
      action: {
        label: "Undo",
        onClick: () =>
          setInvoice((inv) => {
            const arr = [...(inv.items || [])];
            arr.splice(Math.min(idx, arr.length), 0, removed);
            return { ...inv, items: arr };
          }),
      },
    });
  };
  const moveItem = (from, to) => {
    if (from === to || to < 0 || to >= invoice.items.length) return;
    setItems((arr) => {
      const copy = [...arr];
      const [m] = copy.splice(from, 1);
      copy.splice(to, 0, m);
      return copy;
    });
  };

  // Enter moves to the next line (adding one at the end); Alt+↑/↓ moves the line.
  const onItemKeyDown = (e, idx) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      const next = invoice.items[idx + 1];
      if (next) descRefs.current.get(next.id)?.focus();
      else addItem(idx);
    } else if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      const to = idx + (e.key === "ArrowUp" ? -1 : 1);
      pendingFocus.current = invoice.items[idx]?.id;
      moveItem(idx, to);
    }
  };

  const setStatus = (status) => {
    setInvoice((inv) => ({ ...inv, status }));
    if (status === "paid" || status === "overdue") {
      setStampKey((k) => k + 1);
      play("thud");
    }
  };

  function handleImageUpload(file, kind) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast({ message: "That image is over 5 MB. Choose a smaller one.", tone: "error" });
      return;
    }
    const reader = new FileReader();
    reader.onload = ({ target }) => {
      if (target?.result) setInvoice((inv) => ({ ...inv, [`${kind}DataUrl`]: target.result }));
    };
    reader.readAsDataURL(file);
  }
  const removeImage = (kind) => setInvoice((inv) => ({ ...inv, [`${kind}DataUrl`]: null }));

  const totals = computeTotals(invoice.items, invoice.taxPercent);

  /* ---------- save (POST new, PUT existing); falls back to this device if the server is down ---------- */
  const handleSave = useCallback(async () => {
    if (saving) return;
    setSaving(true);
    const items = toNumericItems(invoice.items).filter((it) => it.description.trim() || it.unitPrice);
    const t = computeTotals(items, invoice.taxPercent);
    const prepared = {
      issueDate: invoice.issueDate || "",
      dueDate: invoice.dueDate || "",
      fromBusinessName: invoice.fromBusinessName || "",
      fromEmail: invoice.fromEmail || "",
      fromAddress: invoice.fromAddress || "",
      fromPhone: invoice.fromPhone || "",
      fromTaxId: invoice.fromTaxId || invoice.fromGst || "",
      client: invoice.client || {},
      items,
      currency: invoice.currency || "USD",
      status: invoice.status || "draft",
      taxPercent: Number(invoice.taxPercent ?? 0) || 0,
      subtotal: t.subtotal,
      tax: t.tax,
      total: t.total,
      logoDataUrl: invoice.logoDataUrl || null,
      stampDataUrl: invoice.stampDataUrl || null,
      signatureDataUrl: invoice.signatureDataUrl || null,
      signatureName: invoice.signatureName || "",
      signatureTitle: invoice.signatureTitle || "",
      notes: invoice.notes || "",
      brandColor: invoice.brandColor || "",
      localId: invoice.id,
    };
    if (invoice.invoiceNumber && String(invoice.invoiceNumber).trim()) prepared.invoiceNumber = String(invoice.invoiceNumber).trim();

    const endpoint = isEditing && invoice.id ? `${API_BASE}/api/invoices/${encodeURIComponent(invoice.id)}` : `${API_BASE}/api/invoices`;
    const method = isEditing && invoice.id ? "PUT" : "POST";

    let res = null;
    try {
      res = await apiFetch(endpoint, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(prepared) });
    } catch {
      res = null;
    }

    if (res && res.status === 409) {
      const json = await res.json().catch(() => null);
      toast({ message: json?.message || "That invoice number is taken. Choose another.", tone: "error" });
      setSaving(false);
      return;
    }

    if (res && res.ok) {
      const json = await res.json().catch(() => null);
      const saved = json?.data || {};
      const number = saved.invoiceNumber ?? prepared.invoiceNumber ?? invoice.invoiceNumber;
      const merged = { ...prepared, id: saved._id ?? invoice.id, invoiceNumber: number, subtotal: saved.subtotal ?? t.subtotal, tax: saved.tax ?? t.tax, total: saved.total ?? t.total };
      const all = getStoredInvoices();
      const idx = all.findIndex((x) => x && (x.id === invoice.id || x._id === invoice.id || x.invoiceNumber === number));
      if (idx >= 0) all[idx] = merged;
      else all.unshift(merged);
      saveStoredInvoices(all);
      play("pop");
      toast({ message: `Invoice ${number} ${isEditing ? "updated" : "saved"}.`, tone: "success" });
      router.push(`/app/invoices/${encodeURIComponent(number || merged.id)}`);
      return;
    }

    if (res) {
      // The server answered with an error: tell the person why and keep their work here.
      const json = await res.json().catch(() => null);
      toast({ message: json?.message || "The invoice couldn't be saved. Check the fields and try again.", tone: "error" });
      setSaving(false);
      return;
    }

    // Network failure: keep a copy on this device so nothing is lost.
    const all = getStoredInvoices();
    const local = { ...invoice, items: toNumericItems(invoice.items), taxPercent: toNumericTax(invoice.taxPercent), ...t };
    const idx = all.findIndex((x) => x && (x.id === invoice.id || x._id === invoice.id || x.invoiceNumber === invoice.invoiceNumber));
    if (idx >= 0) all[idx] = local;
    else all.unshift(local);
    saveStoredInvoices(all);
    toast({ message: "Couldn't reach the server, so the invoice is saved on this device only. Save again once you're back online.", tone: "error" });
    setSaving(false);
  }, [saving, invoice, isEditing, router, toast]);

  // Ctrl/⌘+S saves.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleSave]);

  function handlePreview() {
    const prepared = { ...invoice, items: toNumericItems(invoice.items), taxPercent: toNumericTax(invoice.taxPercent), ...totals };
    setNavState(invoice.id, prepared);
    router.push(`/app/invoices/${encodeURIComponent(invoice.id)}/preview`);
  }

  const paper = useMemo(() => paperData({ ...invoice, items: toNumericItems(invoice.items) }, profile), [invoice, profile]);
  const aiCount = Object.keys(ai.fields).length;
  const aiClass = (key) => (ai.fields[key] ? "ai-field" : "");

  if (!ready) {
    return (
      <div className="grid xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-8" aria-busy="true">
        <div className="paper h-[480px] animate-pulse" />
        <div className="paper h-[640px] animate-pulse hidden xl:block" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="paper max-w-[520px] mx-auto p-10 text-center">
        <h1 className="m-0 text-2xl font-bold">We couldn&apos;t find that invoice</h1>
        <p className="m-0 mt-2 text-ink-soft">It may have been deleted, or the link is wrong.</p>
        <button type="button" onClick={() => router.push("/app/invoices")} className={`${s.primaryButton} mt-6`}>
          Go to invoices
        </button>
      </div>
    );
  }

  return (
    <div className="pb-24 sm:pb-0">
      <div className={s.header}>
        <div className="min-w-0">
          <h1 className={s.title}>{isEditing ? `Edit ${invoice.invoiceNumber || "invoice"}` : "New invoice"}</h1>
          <p className={s.subtitle}>The invoice paper updates as you type. Press Enter in a line to add the next one.</p>
        </div>
        <div className="hidden sm:flex gap-2">
          <button type="button" onClick={handlePreview} className={s.secondaryButton}>
            <Eye className="w-4 h-4" aria-hidden="true" /> Preview
          </button>
          <button type="button" onClick={handleSave} disabled={saving} className={s.primaryButton}>
            <Save className="w-4 h-4" aria-hidden="true" /> {saving ? "Saving…" : isEditing ? "Save changes" : "Save invoice"}
          </button>
        </div>
      </div>

      {aiCount > 0 && (
        <div className={s.aiNotice} role="status">
          <Sparkles className="w-5 h-5 shrink-0 text-ink" aria-hidden="true" />
          <p className="m-0">
            <span className="font-bold">The AI filled in the highlighted parts.</span> Check them before you send. A highlight
            disappears once you edit that field.
          </p>
        </div>
      )}

      <div className={s.layout}>
        <form className="flex flex-col gap-6 min-w-0" onSubmit={(e) => e.preventDefault()} noValidate>
          {/* Client */}
          <section className={s.card} aria-labelledby="sec-client">
            <h2 id="sec-client" className={s.cardTitle}>Who is it for?</h2>
            <div className={s.grid2}>
              <div className="sm:col-span-2">
                <label className={s.label} htmlFor="client-name">Client name</label>
                <ClientNameInput
                  id="client-name"
                  value={invoice.client?.name || ""}
                  onChange={(v) => setClient("name", v)}
                  onPick={pickClient}
                  className={`${s.input} ${aiClass("client.name")}`}
                />
              </div>
              <div>
                <label className={s.label} htmlFor="client-email">Email</label>
                <input id="client-email" type="email" autoComplete="off" value={invoice.client?.email || ""} onChange={(e) => setClient("email", e.target.value)} placeholder="client@example.com" className={`${s.input} ${aiClass("client.email")}`} />
              </div>
              <div>
                <label className={s.label} htmlFor="client-phone">Phone</label>
                <input id="client-phone" value={invoice.client?.phone || ""} onChange={(e) => setClient("phone", e.target.value)} placeholder="Optional" className={`${s.input} ${aiClass("client.phone")}`} />
              </div>
              <div className="sm:col-span-2">
                <label className={s.label} htmlFor="client-taxid">GSTIN or PAN</label>
                <input id="client-taxid" autoComplete="off" value={invoice.client?.taxId || ""} onChange={(e) => setClient("taxId", e.target.value.toUpperCase())} placeholder="Optional. Needed for a demand notice" className={s.input} />
              </div>
              <div className="sm:col-span-2">
                <label className={s.label} htmlFor="client-address">Address</label>
                <textarea id="client-address" rows={2} value={invoice.client?.address || ""} onChange={(e) => setClient("address", e.target.value)} placeholder="Optional" className={`${s.textarea} ${aiClass("client.address")}`} />
              </div>
            </div>
          </section>

          {/* Line items */}
          <section className={s.card} aria-labelledby="sec-items">
            <div className="flex items-center justify-between gap-3">
              <h2 id="sec-items" className={s.cardTitle}>What did you do?</h2>
              <div className={s.segmented} role="group" aria-label="Currency">
                {CURRENCIES.map(({ code, label }) => (
                  <button key={code} type="button" aria-pressed={invoice.currency === code} onClick={() => setField("currency", code)} className={`${s.segment} ${invoice.currency === code ? s.segmentOn : s.segmentOff}`}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className={`${s.itemsHead} hidden sm:grid`} aria-hidden="true">
              <span />
              <span>Description</span>
              <span className="text-center">Qty</span>
              <span className="text-right">Price</span>
              <span className="text-right">Amount</span>
              <span />
            </div>
            <ol className="list-none m-0 p-0 flex flex-col gap-2" aria-label="Line items">
              {invoice.items.map((it, idx) => (
                <li
                  key={it.id}
                  className={`${s.itemRow} ${aiClass("items") ? "bg-highlighter-soft/60" : ""}`}
                  onDragOver={(e) => {
                    if (dragFrom.current === null) return;
                    e.preventDefault();
                    if (dragFrom.current !== idx) {
                      moveItem(dragFrom.current, idx);
                      dragFrom.current = idx;
                    }
                  }}
                >
                  <button
                    type="button"
                    draggable
                    onDragStart={(e) => {
                      dragFrom.current = idx;
                      e.dataTransfer.effectAllowed = "move";
                    }}
                    onDragEnd={() => {
                      dragFrom.current = null;
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                        e.preventDefault();
                        moveItem(idx, idx + (e.key === "ArrowUp" ? -1 : 1));
                      }
                    }}
                    className={s.grip}
                    aria-label={`Move line ${idx + 1}. Drag, or use the arrow keys.`}
                    title="Drag to reorder"
                  >
                    <GripVertical className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <input
                    ref={(el) => {
                      if (el) descRefs.current.set(it.id, el);
                      else descRefs.current.delete(it.id);
                    }}
                    value={it.description ?? ""}
                    onChange={(e) => updateItem(idx, "description", e.target.value)}
                    onKeyDown={(e) => onItemKeyDown(e, idx)}
                    placeholder={idx === 0 ? "e.g. Logo design" : "Next item"}
                    className={`${s.input} ${s.descInput}`}
                    aria-label={`Line ${idx + 1} description`}
                  />
                  <div className={s.stepper}>
                    <button type="button" onClick={() => stepQty(idx, -1)} className={s.stepButton} aria-label={`Decrease line ${idx + 1} quantity`}>
                      <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <input
                      inputMode="decimal"
                      value={String(it.qty ?? "")}
                      onChange={(e) => updateItem(idx, "qty", e.target.value)}
                      onKeyDown={(e) => onItemKeyDown(e, idx)}
                      className={s.qtyInput}
                      aria-label={`Line ${idx + 1} quantity`}
                    />
                    <button type="button" onClick={() => stepQty(idx, 1)} className={s.stepButton} aria-label={`Increase line ${idx + 1} quantity`}>
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <div className={s.priceWrap}>
                    <span className={s.pricePrefix} aria-hidden="true">{currencySymbol(invoice.currency)}</span>
                    <input
                      inputMode="decimal"
                      value={String(it.unitPrice ?? "")}
                      onChange={(e) => updateItem(idx, "unitPrice", e.target.value)}
                      onKeyDown={(e) => onItemKeyDown(e, idx)}
                      onFocus={(e) => e.target.select()}
                      className={s.priceInput}
                      aria-label={`Line ${idx + 1} price`}
                    />
                  </div>
                  <span className={s.amount}>{formatMoney(Number(it.qty || 0) * Number(it.unitPrice || 0), invoice.currency)}</span>
                  <button type="button" onClick={() => removeItem(idx)} className={s.removeButton} aria-label={`Remove line ${idx + 1}`} disabled={invoice.items.length === 1}>
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ol>
            <button type="button" onClick={() => addItem()} className={s.addButton}>
              <Plus className="w-4 h-4" aria-hidden="true" /> Add a line
            </button>

            <div className={s.taxRow}>
              <label htmlFor="tax" className="font-bold">Tax</label>
              <div className={s.priceWrap}>
                <input
                  id="tax"
                  inputMode="decimal"
                  value={String(invoice.taxPercent ?? 0)}
                  onChange={(e) => {
                    const text = e.target.value.trim();
                    if (DECIMAL_INPUT.test(text) && Number(text || 0) <= 100) setField("taxPercent", text);
                  }}
                  className={`${s.priceInput} !pl-3 !pr-8 w-24 ${aiClass("taxPercent")}`}
                />
                <span className={s.priceSuffix} aria-hidden="true">%</span>
              </div>
              {Number(invoice.taxPercent || 0) > 0 && (
                <button type="button" onClick={() => setField("taxPercent", "0")} className="text-sm font-bold text-ultra hover:underline">
                  No GST
                </button>
              )}
              <span className="ml-auto text-ink-soft tabular">{formatMoney(totals.tax, invoice.currency)}</span>
            </div>
          </section>

          {/* Dates, number, status */}
          <section className={s.card} aria-labelledby="sec-when">
            <h2 id="sec-when" className={s.cardTitle}>When is it due?</h2>
            <div className={s.grid3}>
              <div>
                <label className={s.label} htmlFor="issue">Issued</label>
                <input id="issue" type="date" value={invoice.issueDate || ""} onChange={(e) => setField("issueDate", e.target.value)} className={`${s.input} ${aiClass("issueDate")}`} />
              </div>
              <div>
                <label className={s.label} htmlFor="due">Due</label>
                <input id="due" type="date" value={invoice.dueDate || ""} onChange={(e) => setField("dueDate", e.target.value)} className={`${s.input} ${aiClass("dueDate")}`} />
                <div className="flex gap-1.5 mt-2 flex-wrap">
                  {[7, 14, 30].map((d) => (
                    <button key={d} type="button" onClick={() => setField("dueDate", addDaysISO(invoice.issueDate || todayISO(), d))} className={s.chip}>
                      {d} days
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className={s.label} htmlFor="number">Invoice number</label>
                <input id="number" value={invoice.invoiceNumber || ""} onChange={(e) => setField("invoiceNumber", e.target.value)} className={`${s.input} tabular`} />
              </div>
            </div>
            <fieldset className="mt-5 border-0 p-0 m-0">
              <legend className={s.label}>Status</legend>
              <div className={`${s.segmented} mt-1.5 flex-wrap`}>
                {STATUSES.map((st) => (
                  <button key={st.value} type="button" aria-pressed={invoice.status === st.value} onClick={() => setStatus(st.value)} className={`${s.segment} ${invoice.status === st.value ? s.segmentOn : s.segmentOff}`}>
                    {st.label}
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="mt-5">
              <label className={s.label} htmlFor="notes">Notes for the client</label>
              <textarea id="notes" rows={2} value={invoice.notes || ""} onChange={(e) => setField("notes", e.target.value)} placeholder="Payment details, thanks, anything else" className={`${s.textarea} ${aiClass("notes")}`} />
            </div>
          </section>

          <section className={s.card} aria-label="Look">
            <AccentPicker value={invoice.brandColor || ""} profileColor={profile?.brandColor || ""} onChange={(c) => setField("brandColor", c)} />
            <p className="m-0 mt-2 text-sm text-ink-soft">Colours the bar, title and table lines of this invoice only.</p>
          </section>

          {/* From + branding, folded away: it usually comes from the business profile */}
          <details className={s.card}>
            <summary className={s.summary}>
              <span>
                <span className={s.cardTitle}>From you, and branding</span>
                <span className="block text-sm text-ink-soft font-normal mt-0.5">
                  Filled in from your business profile. Change it for this invoice only.
                </span>
              </span>
              <ChevronDown className="w-5 h-5 shrink-0 details-chevron" aria-hidden="true" />
            </summary>
            <div className={`${s.grid2} mt-5`}>
              {[
                ["fromBusinessName", "Business name", "sm:col-span-2"],
                ["fromEmail", "Email", ""],
                ["fromPhone", "Phone", ""],
                ["fromTaxId", "Tax ID (EIN or VAT)", "sm:col-span-2"],
              ].map(([key, label, span]) => (
                <div key={key} className={span}>
                  <label className={s.label} htmlFor={key}>{label}</label>
                  <input id={key} value={invoice[key] ?? ""} onChange={(e) => setField(key, e.target.value)} className={s.input} />
                </div>
              ))}
              <div className="sm:col-span-2">
                <label className={s.label} htmlFor="fromAddress">Address</label>
                <textarea id="fromAddress" rows={2} value={invoice.fromAddress ?? ""} onChange={(e) => setField("fromAddress", e.target.value)} className={s.textarea} />
              </div>
            </div>
            <div className="grid sm:grid-cols-3 gap-4 mt-6">
              {[
                ["logo", "Logo"],
                ["stamp", "Company stamp"],
                ["signature", "Signature"],
              ].map(([kind, label]) => (
                <ImageField key={kind} kind={kind} label={label} value={invoice[`${kind}DataUrl`]} onUpload={handleImageUpload} onRemove={removeImage} />
              ))}
            </div>
            <div className={`${s.grid2} mt-4`}>
              <div>
                <label className={s.label} htmlFor="sig-name">Signed by</label>
                <input id="sig-name" value={invoice.signatureName || ""} onChange={(e) => setField("signatureName", e.target.value)} placeholder="Your name" className={s.input} />
              </div>
              <div>
                <label className={s.label} htmlFor="sig-title">Title</label>
                <input id="sig-title" value={invoice.signatureTitle || ""} onChange={(e) => setField("signatureTitle", e.target.value)} placeholder="e.g. Director" className={s.input} />
              </div>
            </div>
          </details>
        </form>

        <aside className={s.paperColumn} aria-label="Live preview">
          <div className="xl:sticky xl:top-24">
            <p className={s.paperCaption}>Live preview</p>
            <InvoicePaper data={paper} aiFields={ai.fields} aiSource={ai.source} reveal={reveal} stampKey={stampKey} live compact />
          </div>
        </aside>
      </div>

      {/* Mobile save bar */}
      <div className={s.mobileBar}>
        <div className="min-w-0">
          <p className="m-0 text-xs text-ink-soft">Total</p>
          <p className="m-0 font-display font-extrabold text-lg tabular truncate">{formatMoney(totals.total, invoice.currency)}</p>
        </div>
        <button type="button" onClick={handlePreview} className={s.secondaryButton} aria-label="Preview">
          <Eye className="w-4 h-4" aria-hidden="true" />
        </button>
        <button type="button" onClick={handleSave} disabled={saving} className={s.primaryButton}>
          <Save className="w-4 h-4" aria-hidden="true" /> {saving ? "Saving…" : "Save"}
        </button>
      </div>
    </div>
  );
}

function ImageField({ kind, label, value, onUpload, onRemove }) {
  const inputId = `upload-${kind}`;
  return (
    <div>
      <p className={s.label}>{label}</p>
      <div className={s.imageBox}>
        {value ? (
          <img src={value} alt="" className="max-h-16 max-w-full object-contain" onError={(e) => (e.currentTarget.style.display = "none")} />
        ) : (
          <ImageOff className="w-6 h-6 text-ink-faint" aria-hidden="true" />
        )}
      </div>
      <div className="flex gap-1.5 mt-2">
        <label htmlFor={inputId} className={`${s.smallButton} cursor-pointer`}>
          <Upload className="w-3.5 h-3.5" aria-hidden="true" /> {value ? "Change" : "Upload"}
        </label>
        <input id={inputId} type="file" accept="image/*" className="sr-only" onChange={(e) => onUpload(e.target.files?.[0], kind)} />
        {value && (
          <button type="button" onClick={() => onRemove(kind)} className={s.smallButton}>
            Remove
          </button>
        )}
      </div>
    </div>
  );
}
