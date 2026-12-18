"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { heroStyles as s } from "@/assets/dummyStyles";
import Stamp from "@/components/fx/Stamp";
import { useReducedMotion } from "@/lib/motion";

const PROMPT = "Logo design for Greenleaf Studio, 2 concepts at $225 each, plus brand guide $180. Due in two weeks.";
const LINES = [
  { d: "Logo concept", q: 2, p: 225 },
  { d: "Brand guide", q: 1, p: 180 },
];
const money = (n) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2 })}`;

// The landing page's one self-playing moment: a sentence is typed, then the
// invoice writes itself and gets stamped. Shown finished with reduced motion.
const Hero = () => {
  const reduced = useReducedMotion();
  const [typedRaw, setTyped] = useState(0);
  const [stageRaw, setStage] = useState(0); // 0 typing, 1 lines, 2 stamped
  const typed = reduced ? PROMPT.length : typedRaw;
  const stage = reduced ? 2 : stageRaw;

  useEffect(() => {
    if (reduced) return undefined;
    let i = 0;
    const timers = [];
    const tick = setInterval(() => {
      i += 2;
      setTyped(Math.min(i, PROMPT.length));
      if (i >= PROMPT.length) {
        clearInterval(tick);
        timers.push(setTimeout(() => setStage(1), 350));
        timers.push(setTimeout(() => setStage(2), 1700));
      }
    }, 28);
    return () => {
      clearInterval(tick);
      timers.forEach(clearTimeout);
    };
  }, [reduced]);

  const subtotal = LINES.reduce((a, l) => a + l.q * l.p, 0);

  return (
    <section className={s.section}>
      <div className={s.container}>
        <div className="flex flex-col gap-6 max-w-[560px]">
          <h1 className={s.heading}>Describe the job. Get the invoice.</h1>
          <p className={s.lead}>
            Type what you did in plain words. PromptToInvoice turns it into a tidy, branded invoice, marks
            anything you should double-check, and keeps track of who has paid.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/signup" className={s.primary}>
              <Sparkles className="w-5 h-5" aria-hidden="true" />
              Make your first invoice
            </Link>
            <a href="#how" className={s.secondary}>See how it works</a>
          </div>
          <p className="m-0 text-sm text-ink-soft">Free to start. No card needed.</p>
        </div>

        <div className="relative w-full max-w-[520px] justify-self-center lg:justify-self-end" aria-hidden="true">
          <div className="rounded-2xl bg-paper/70 border border-line px-4 py-3 mb-4 shadow-soft">
            <p className="m-0 text-xs font-bold text-ink-soft">You type</p>
            <p className="m-0 mt-1 text-[15px] min-h-[3em]">
              {PROMPT.slice(0, typed)}
              {stage === 0 && <span className="inline-block w-[2px] h-[1em] align-[-2px] bg-ultra ml-0.5 animate-pulse" />}
            </p>
          </div>

          <div className="paper relative px-7 pt-7 pb-24 rotate-[0.8deg]">
            <div className="absolute inset-x-0 top-0 h-1.5 rounded-t-md bg-[#2E8B57]" />
            <div className="flex justify-between items-start gap-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#2E8B57] text-white flex items-center justify-center font-display font-extrabold">G</div>
                <div>
                  <p className="m-0 font-bold text-[15px]">Greenleaf Studio</p>
                  <p className="m-0 text-xs text-ink-soft">Bill to: Acme Corp</p>
                </div>
              </div>
              <p className="m-0 font-display font-extrabold text-2xl">Invoice</p>
            </div>
            <div className="mt-6 border-t-2 border-ink">
              {LINES.map((l, i) => (
                <div
                  key={l.d}
                  className={`grid grid-cols-[1fr_auto] gap-3 py-2.5 border-b border-line text-[15px] tabular ${stage >= 1 ? "write-in" : "opacity-0"}`}
                  style={{ "--i": i }}
                >
                  <span>
                    <span className={stage >= 1 ? "ai-mark" : ""}>{l.d}</span>
                    <span className="text-ink-soft"> × {l.q}</span>
                  </span>
                  <span>{money(l.q * l.p)}</span>
                </div>
              ))}
            </div>
            <div className={`mt-4 flex justify-between items-baseline ${stage >= 1 ? "write-in" : "opacity-0"}`} style={{ "--i": 2 }}>
              <span className="text-sm text-ink-soft">Due in 14 days</span>
              <span className="font-display font-extrabold text-2xl tabular">{money(subtotal)}</span>
            </div>
            <p className={`m-0 mt-5 text-sm text-ink-soft ${stage >= 1 ? "write-in" : "opacity-0"}`} style={{ "--i": 3 }}>
              Thank you for your business.
            </p>
            {/* The stamp lands in the blank space at the foot of the page, never over figures. */}
            {stage >= 2 && <Stamp status="paid" animate className="absolute right-8 bottom-6" />}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
