"use client";

import React, { useEffect, useRef, useState } from "react";
import { Sparkles, X } from "lucide-react";
import { aiInvoiceModalStyles as s } from "@/assets/dummyStyles";

// Example prompts to click: they show what the AI understands and get people started.
const STARTERS = [
  "Website redesign for Northwind Cafe: 3 pages at $400 each, plus hosting setup $150. Due in 30 days.",
  "10 hours of bookkeeping for Rivera & Co at $45/hour, 8% tax, send to ana@rivera.example",
  "Wedding photography for Sam and Priya, full day $1,800, album $350, due on the 1st of next month.",
];

const AiInvoiceModal = ({ open, onClose, onGenerate, initialText = "" }) => {
  const [text, setText] = useState(initialText || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const textRef = useRef(null);
  const dialogRef = useRef(null);

  // Start fresh each time it opens (state adjusted during render).
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setText(initialText || "");
      setError("");
      setLoading(false);
    }
  }

  // Latest values for the key handler, so the effect below runs only on open/close.
  const live = useRef({ loading, onClose });
  useEffect(() => {
    live.current = { loading, onClose };
  });

  // Focus the text box on open and give focus back on close; Esc closes; Tab stays inside.
  useEffect(() => {
    if (!open) return undefined;
    const prevFocus = document.activeElement;
    textRef.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape" && !live.current.loading) live.current.onClose?.();
      if (e.key === "Tab" && dialogRef.current) {
        const f = dialogRef.current.querySelectorAll("button:not([disabled]), textarea:not([disabled]), [href]");
        const first = f[0];
        const last = f[f.length - 1];
        if (!first) return;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      prevFocus?.focus?.();
    };
  }, [open]);

  const pickStarter = (st) => {
    setText(st);
    requestAnimationFrame(() => {
      const el = textRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(st.length, st.length);
    });
  };

  if (!open) return null;

  async function handleGenerateClick() {
    setError("");
    const row = (text || "").trim();
    if (!row) {
      setError("Describe the work first: who it's for, what you did and what it costs.");
      textRef.current?.focus();
      return;
    }
    try {
      setLoading(true);
      await onGenerate?.(row);
    } catch (err) {
      setError((err && (err.message || String(err))) || "The AI couldn't make an invoice from that. Try again.");
    } finally {
      setLoading(false);
    }
  }

  const quota = /quota|exhausted|resource_exhausted/i.test(String(error));

  return (
    <div className={s.overlay} role="dialog" aria-modal="true" aria-labelledby="ai-title">
      <div className={s.backdrop} onClick={() => !loading && onClose?.()} />
      <div className={s.modal} ref={dialogRef}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="ai-title" className={s.title}>
              <Sparkles className="w-6 h-6 text-ultra" aria-hidden="true" />
              Describe the job
            </h2>
            <p className={s.description}>
              Write it the way you&apos;d tell a friend. The AI fills in the invoice and highlights everything it added, so
              you know what to check.
            </p>
          </div>
          <button type="button" onClick={() => onClose?.()} className={s.closeButton} aria-label="Close" disabled={loading}>
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <label htmlFor="ai-text" className="sr-only">
          What did you do, for whom, and for how much?
        </label>
        <textarea
          id="ai-text"
          ref={textRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "Enter") handleGenerateClick();
          }}
          placeholder="e.g. Logo design for GreenVibe, 2 concepts at $120 each, final files in PNG and vector. Due in two weeks."
          rows={5}
          className={s.textarea}
          disabled={loading}
        />

        {!text.trim() && (
          <div className="mt-3">
            <p className="m-0 text-sm font-bold text-ink-soft">Or start from an example</p>
            <div className="mt-2 flex flex-col gap-2">
              {STARTERS.map((st) => (
                <button key={st} type="button" onClick={() => pickStarter(st)} className={s.starter}>
                  {st}
                </button>
              ))}
            </div>
          </div>
        )}

        {error && (
          <div className={s.error} role="alert">
            <p className="m-0">{String(error)}</p>
            {quota && <p className="m-0 mt-1.5">The AI is busy right now. Try again in a few minutes, or create the invoice by hand.</p>}
          </div>
        )}

        <div className={s.actions}>
          <span className="hidden sm:inline text-sm text-ink-soft mr-auto">Ctrl + Enter to generate</span>
          <button type="button" onClick={() => onClose?.()} className={s.cancel} disabled={loading}>
            Cancel
          </button>
          <button type="button" onClick={handleGenerateClick} disabled={loading} className={s.generate} aria-busy={loading}>
            <Sparkles className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
            {loading ? "Writing your invoice…" : "Make the invoice"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AiInvoiceModal;
