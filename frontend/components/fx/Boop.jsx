"use client";

import { useEffect, useState } from "react";

// Wrap an icon: on hover (or when `trigger` changes) it gives a quick springy
// nudge and settles back. Pure CSS transition; no motion with reduced motion.
export default function Boop({ children, rotate = 0, scale = 1.12, y = 0, timing = 160, className = "" }) {
  const [on, setOn] = useState(false);

  useEffect(() => {
    if (!on) return undefined;
    const id = setTimeout(() => setOn(false), timing);
    return () => clearTimeout(id);
  }, [on, timing]);

  return (
    <span
      onMouseEnter={() => setOn(true)}
      className={`boop inline-flex ${className}`}
      style={{
        transform: on ? `translateY(${y}px) rotate(${rotate}deg) scale(${scale})` : "none",
      }}
    >
      {children}
    </span>
  );
}
