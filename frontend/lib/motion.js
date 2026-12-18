"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

export function prefersReducedMotion() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// True while the person has asked their system for less motion; follows changes.
const QUERY = "(prefers-reduced-motion: reduce)";
function subscribeReducedMotion(onChange) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
export function useReducedMotion() {
  return useSyncExternalStore(subscribeReducedMotion, prefersReducedMotion, () => false);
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

  return reduced ? safeTarget : value;
}
