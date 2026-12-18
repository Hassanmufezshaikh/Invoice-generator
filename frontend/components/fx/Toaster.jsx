"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

// Friendly replacement for alert(): toast({ message, tone, action, duration }).
// tone: "success" | "error" | "info". action: { label, onClick } (e.g. Undo).
const ToastContext = createContext(null);

const ICONS = { success: CheckCircle2, error: AlertCircle, info: Info };
const ICON_COLOR = { success: "text-stamp-paid-soft", error: "text-stamp-late-soft", info: "text-highlighter" };

function ToastItem({ t, onClose }) {
  const Icon = ICONS[t.tone] || Info;
  const [paused, setPaused] = useState(false);
  const remaining = useRef(t.duration);
  const startedAt = useRef(0);

  useEffect(() => {
    if (paused) return undefined;
    startedAt.current = Date.now();
    const id = setTimeout(() => onClose(t.id, "timeout"), remaining.current);
    return () => {
      clearTimeout(id);
      remaining.current -= Date.now() - startedAt.current;
    };
  }, [paused, t.id, onClose]);

  return (
    <div
      role={t.tone === "error" ? "alert" : "status"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="toast-rise pointer-events-auto relative overflow-hidden flex items-start gap-3 rounded-2xl bg-ink text-white pl-4 pr-2 py-3 shadow-lift w-[min(92vw,420px)]"
    >
      <Icon className={`w-5 h-5 mt-0.5 shrink-0 ${ICON_COLOR[t.tone] || ""}`} aria-hidden="true" />
      <p className="m-0 flex-1 text-[15px] leading-snug py-0.5">{t.message}</p>
      {t.action && (
        <button
          type="button"
          onClick={() => {
            t.action.onClick?.();
            onClose(t.id, "action");
          }}
          className="shrink-0 min-h-[36px] px-3 rounded-lg bg-highlighter text-ink font-bold text-sm hover:brightness-95"
        >
          {t.action.label}
        </button>
      )}
      <button
        type="button"
        onClick={() => onClose(t.id, "dismiss")}
        aria-label="Dismiss"
        className="shrink-0 w-9 h-9 rounded-lg flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10"
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
      <span
        aria-hidden="true"
        className="toast-timer absolute left-0 bottom-0 h-[3px] bg-white/30"
        style={{ animationDuration: `${t.duration}ms`, animationPlayState: paused ? "paused" : "running" }}
      />
    </div>
  );
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const handlers = useRef(new Map());
  const nextId = useRef(1);
  const order = useRef([]); // ids on screen, oldest first

  const close = useCallback((id, reason) => {
    const onClose = handlers.current.get(id);
    handlers.current.delete(id);
    order.current = order.current.filter((x) => x !== id);
    setToasts((list) => list.filter((t) => t.id !== id));
    if (onClose) onClose(reason);
  }, []);

  const toast = useCallback((input) => {
    const opts = typeof input === "string" ? { message: input } : input || {};
    const id = nextId.current++;
    const t = {
      id,
      message: opts.message || "",
      tone: opts.tone || "success",
      action: opts.action || null,
      duration: opts.duration ?? (opts.action ? 6000 : opts.tone === "error" ? 7000 : 4000),
    };
    // At most four on screen. A toast pushed off the stack still closes
    // properly, so its onClose runs (an undoable delete then goes through).
    while (order.current.length >= 4) close(order.current[0], "evicted");
    if (opts.onClose) handlers.current.set(id, opts.onClose);
    order.current = [...order.current, id];
    setToasts((list) => [...list, t]);
    return id;
  }, [close]);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        aria-live="polite"
        className="no-print fixed z-[90] bottom-4 left-1/2 -translate-x-1/2 sm:left-auto sm:right-6 sm:translate-x-0 flex flex-col items-end gap-2 pointer-events-none"
      >
        {toasts.map((t) => (
          <ToastItem key={t.id} t={t} onClose={close} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    // Outside the provider (should not happen): fall back to the console.
    return (o) => console.info(typeof o === "string" ? o : o?.message);
  }
  return ctx;
}
