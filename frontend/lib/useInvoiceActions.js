"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { API_BASE, apiFetch } from "@/lib/api";
import { play } from "@/lib/sound";
import { useToast } from "@/components/fx/Toaster";
import { celebrateFirstPaid } from "@/components/fx/confetti";

// Every screen that changes an invoice's status or deletes one does it here,
// so the feedback is the same everywhere: a toast with Undo, the optional
// sound, and confetti for the very first paid invoice.
//
// `invoiceKey` identifies an invoice in lists and API calls (the _id, falling
// back to the number). `invoicePath` builds its page URL, which always uses the
// invoice number. `onChange()` runs after the server has the change.
export function invoiceKey(inv) {
  return inv?._id || inv?.invoiceNumber || inv?.id;
}

export function invoicePath(inv, suffix = "") {
  return `/app/invoices/${encodeURIComponent(inv?.invoiceNumber || inv?._id || inv?.id)}${suffix}`;
}

async function putStatus(inv, status) {
  const res = await apiFetch(`${API_BASE}/api/invoices/${encodeURIComponent(invoiceKey(inv))}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error(String(res.status));
  return (await res.json().catch(() => null))?.data ?? null;
}

// Optimistic: `apply(status)` updates the screen at once; it's rolled back on
// failure. `saved(invoice)` receives the server's copy (with its new history).
async function changeStatus(ctx, inv, status, { apply, saved, point, undoable = true } = {}) {
  const { toast, changed } = ctx;
  const previous = inv.status;
  apply?.(status);
  try {
    const updated = await putStatus(inv, status);
    if (updated) saved?.(updated);
  } catch {
    apply?.(previous);
    toast({ message: `${inv.invoiceNumber || "The invoice"} didn't change. Check your connection and try again.`, tone: "error" });
    return false;
  }
  if (status === "paid") {
    play("pop");
    celebrateFirstPaid(point);
  } else if (status === "overdue") {
    play("thud");
  }
  if (undoable) {
    toast({
      message: status === "paid" ? `${inv.invoiceNumber} marked paid. Nice!` : `${inv.invoiceNumber} marked ${status}.`,
      tone: "success",
      action: { label: "Undo", onClick: () => changeStatus(ctx, { ...inv, status }, previous, { apply, saved, point, undoable: false }) },
    });
  }
  changed();
  return true;
}

// Hides the invoice at once (`hide(true)`) and only deletes it on the server
// when the Undo toast goes away without Undo being pressed.
function deleteLater(ctx, inv, { hide }) {
  const { toast, changed } = ctx;
  hide(true);
  toast({
    message: `${inv.invoiceNumber || "Invoice"} deleted.`,
    tone: "info",
    action: { label: "Undo", onClick: () => {} },
    duration: 6000,
    onClose: async (reason) => {
      if (reason === "action") {
        hide(false);
        return;
      }
      try {
        const res = await apiFetch(`${API_BASE}/api/invoices/${encodeURIComponent(invoiceKey(inv))}`, { method: "DELETE" });
        if (!res.ok && res.status !== 404) throw new Error(String(res.status));
        changed();
      } catch {
        hide(false);
        toast({ message: `${inv.invoiceNumber || "The invoice"} couldn't be deleted, so it's back in the list.`, tone: "error" });
      }
    },
  });
}

export function useInvoiceActions({ onChange } = {}) {
  const toast = useToast();
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });
  const ctx = useMemo(() => ({ toast, changed: () => onChangeRef.current?.() }), [toast]);
  const setStatus = useCallback((inv, status, opts) => changeStatus(ctx, inv, status, opts), [ctx]);
  const deleteWithUndo = useCallback((inv, opts) => deleteLater(ctx, inv, opts), [ctx]);
  return { setStatus, deleteWithUndo };
}
