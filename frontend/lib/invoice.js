"use client";

import { useEffect, useState } from "react";
import { API_BASE, apiFetch } from "@/lib/api";
import { resolveImageUrl } from "@/lib/images";

// Invoice maths and shapes shared by the editor, the preview and the paper.
// The server recomputes totals on save; these are for display only.

export function computeTotals(items = [], taxPercent = 0) {
  const safe = Array.isArray(items) ? items.filter(Boolean) : [];
  const subtotal = safe.reduce((s, it) => s + Number(it.qty || 0) * Number(it.unitPrice || 0), 0);
  const tax = (subtotal * Number(taxPercent || 0)) / 100;
  return { subtotal, tax, total: subtotal + tax };
}

// While typing, qty / unitPrice / taxPercent hold the raw text ("19.", "") so the
// dot and empty boxes survive. Accept digits with at most one dot and 2 decimals.
export const DECIMAL_INPUT = /^\d*\.?\d{0,2}$/;

// Convert the raw text back to numbers before data leaves the form.
export function toNumericItems(items = []) {
  return (Array.isArray(items) ? items : []).filter(Boolean).map((it) => ({
    ...it,
    qty: Number(it.qty) || 0,
    unitPrice: Number(it.unitPrice) || 0,
  }));
}

// Keep "not set" (undefined/null) so the business-profile default can still apply.
export function toNumericTax(taxPercent) {
  return taxPercent === undefined || taxPercent === null ? taxPercent : Number(taxPercent) || 0;
}

export function uid() {
  try {
    if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  } catch {
    /* fall through */
  }
  return Math.random().toString(36).slice(2, 11);
}

// Older invoices stored the client as a string or with other key names.
export function normalizeClient(raw) {
  if (!raw) return { name: "", email: "", address: "", phone: "", taxId: "" };
  if (typeof raw === "string") return { name: raw, email: "", address: "", phone: "", taxId: "" };
  return {
    name: raw.name ?? raw.company ?? raw.client ?? "",
    email: raw.email ?? raw.emailAddress ?? "",
    address: raw.address ?? raw.addr ?? raw.clientAddress ?? "",
    phone: raw.phone ?? raw.contact ?? raw.mobile ?? "",
    taxId: raw.taxId ?? raw.gstin ?? raw.gst ?? "",
  };
}

// Business profile as the API returns it -> the shape the screens use.
// Legacy aliases (gst, *DataUrl, signatureName) are kept on purpose.
export function normalizeProfile(data) {
  if (!data || typeof data !== "object") return null;
  return {
    businessName: data.businessName ?? data.name ?? "",
    email: data.email ?? "",
    address: data.address ?? "",
    phone: data.phone ?? "",
    taxId: data.taxId ?? data.gst ?? "",
    defaultTaxPercent: Number.isFinite(Number(data.defaultTaxPercent)) ? Number(data.defaultTaxPercent) : 0,
    signatureName: data.signatureOwnerName ?? data.signatureName ?? "",
    signatureTitle: data.signatureOwnerTitle ?? data.signatureTitle ?? "",
    logoUrl: resolveImageUrl(data.logoUrl ?? data.logoDataUrl),
    stampUrl: resolveImageUrl(data.stampUrl ?? data.stampDataUrl),
    signatureUrl: resolveImageUrl(data.signatureUrl ?? data.signatureDataUrl),
    brandColor: /^#[0-9a-fA-F]{6}$/.test(data.brandColor || "") ? data.brandColor : "",
    udyamNumber: data.udyamNumber ?? "",
    enterpriseType: data.enterpriseType ?? "",
  };
}

// The signed-in person's business profile. `profile` is null until loaded
// and stays null when they have not set one up (`loaded` tells them apart).
export function useBusinessProfile() {
  const [state, setState] = useState({ profile: null, loaded: false });
  useEffect(() => {
    let cancelled = false;
    apiFetch(`${API_BASE}/api/businessProfile/me`, { headers: { Accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .then((json) => {
        if (!cancelled) setState({ profile: normalizeProfile(json?.data ?? null), loaded: true });
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return state;
}

// Everything the paper needs, from an invoice plus the profile as fallback.
export function paperData(invoice, profile) {
  const p = profile || {};
  const inv = invoice || {};
  return {
    invoiceNumber: inv.invoiceNumber || "",
    issueDate: inv.issueDate || "",
    dueDate: inv.dueDate || "",
    status: inv.status || "draft",
    currency: inv.currency || "USD",
    from: {
      name: inv.fromBusinessName || p.businessName || "",
      email: inv.fromEmail || p.email || "",
      address: inv.fromAddress || p.address || "",
      phone: inv.fromPhone || p.phone || "",
      taxId: inv.fromTaxId || inv.fromGst || p.taxId || "",
    },
    client: normalizeClient(inv.client),
    items: (Array.isArray(inv.items) ? inv.items : []).filter(Boolean),
    taxPercent: Number(inv.taxPercent ?? p.defaultTaxPercent ?? 0) || 0,
    notes: inv.notes || "",
    logo: resolveImageUrl(inv.logoDataUrl ?? inv.logoUrl ?? p.logoUrl),
    stamp: resolveImageUrl(inv.stampDataUrl ?? inv.stampUrl ?? p.stampUrl),
    signature: resolveImageUrl(inv.signatureDataUrl ?? inv.signatureUrl ?? p.signatureUrl),
    signatureName: inv.signatureName || p.signatureName || "",
    signatureTitle: inv.signatureTitle || p.signatureTitle || "",
    brandColor: inv.brandColor || p.brandColor || "",
  };
}

// Which fields an AI-generated invoice actually filled in, for the highlighter.
export function aiFieldsFrom(ai) {
  if (!ai || typeof ai !== "object") return {};
  const c = normalizeClient(ai.client);
  const f = {};
  if (c.name) f["client.name"] = true;
  if (c.email) f["client.email"] = true;
  if (c.address) f["client.address"] = true;
  if (c.phone) f["client.phone"] = true;
  if (Array.isArray(ai.items) && ai.items.length) f.items = true;
  if (ai.dueDate) f.dueDate = true;
  if (ai.issueDate) f.issueDate = true;
  if (ai.taxPercent !== undefined && ai.taxPercent !== null && ai.taxPercent !== "") f.taxPercent = true;
  if (ai.notes) f.notes = true;
  if (["USD", "EUR", "INR"].includes(ai.currency)) f.currency = true;
  return f;
}
