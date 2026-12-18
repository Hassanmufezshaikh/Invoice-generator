"use client";

import { useEffect, useRef, useState } from "react";

export function prefersReducedMotion() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// True while the person has asked their system for less motion; follows changes.
export function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduced;
}

// A number that springs toward `target` (used for totals). Time-based, so it
// settles in about half a second at any frame rate; with reduced motion it
// jumps straight to the target.
export function useSpringNumber(target) {
  const reduced = useReducedMotion();
  const safeTarget = Number.isFinite(Number(target)) ? Number(target) : 0;
  const [value, setValue] = useState(safeTarget);
  const sim = useRef({ x: safeTarget, v: 0 });

  useEffect(() => {
    if (reduced) {
      sim.current = { x: safeTarget, v: 0 };
      setValue(safeTarget);
      return undefined;
    }
    let raf;
    let last = performance.now();
    const stiffness = 170;
    const damping = 22; // slightly under critical: one tiny overshoot
    const step = (now) => {
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      const s = sim.current;
      const accel = stiffness * (safeTarget - s.x) - damping * s.v;
      s.v += accel * dt;
      s.x += s.v * dt;
      const scale = Math.max(1, Math.abs(safeTarget));
      if (Math.abs(safeTarget - s.x) < scale * 0.0005 && Math.abs(s.v) < scale * 0.005) {
        s.x = safeTarget;
        s.v = 0;
        setValue(safeTarget);
        return;
      }
      setValue(s.x);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [safeTarget, reduced]);

  return value;
}
