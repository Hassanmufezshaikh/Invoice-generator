"use client";

import { prefersReducedMotion } from "@/lib/motion";

// A short confetti burst from a point (defaults to screen centre). Canvas only,
// removed when done. Skipped when the person prefers reduced motion.
const COLORS = ["#3346F0", "#FFE45C", "#1E9E6A", "#E5484D", "#E8A317", "#8B9CFF"];

export function burstConfetti({ x, y, count = 90 } = {}) {
  if (typeof window === "undefined" || prefersReducedMotion()) return;
  const canvas = document.createElement("canvas");
  const dpr = window.devicePixelRatio || 1;
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: "100vw",
    height: "100vh",
    pointerEvents: "none",
    zIndex: "95",
  });
  document.body.appendChild(canvas);
  const c = canvas.getContext("2d");
  c.scale(dpr, dpr);

  const ox = x ?? window.innerWidth / 2;
  const oy = y ?? window.innerHeight / 2;
  const parts = Array.from({ length: count }, () => {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1;
    const speed = 7 + Math.random() * 9;
    return {
      x: ox,
      y: oy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      w: 6 + Math.random() * 6,
      h: 4 + Math.random() * 6,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.4,
      color: COLORS[(Math.random() * COLORS.length) | 0],
    };
  });

  const start = performance.now();
  const DURATION = 1600;
  const frame = (now) => {
    const t = now - start;
    c.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (const p of parts) {
      p.vy += 0.32;
      p.vx *= 0.985;
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;
      c.save();
      c.globalAlpha = Math.max(0, 1 - t / DURATION);
      c.translate(p.x, p.y);
      c.rotate(p.r);
      c.fillStyle = p.color;
      c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      c.restore();
    }
    if (t < DURATION) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}

const FIRST_PAID_KEY = "pti_first_paid_celebrated";

// Confetti the first time someone marks an invoice paid (per browser).
export function celebrateFirstPaid(point) {
  try {
    if (localStorage.getItem(FIRST_PAID_KEY)) return false;
    localStorage.setItem(FIRST_PAID_KEY, "1");
  } catch {
    return false;
  }
  burstConfetti(point);
  return true;
}
