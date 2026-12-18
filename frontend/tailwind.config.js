/** @type {import('tailwindcss').Config} */
module.exports = {
  // Explicit default ('media' = respect the OS/browser color-scheme preference).
  // Nothing in this app uses `dark:` variants yet, but this documents the
  // current behavior rather than leaving it implicit.
  darkMode: "media",

  // Every place Tailwind classes actually appear in this project. Kept split
  // by folder (rather than one broad "./**/*.{js,jsx}") so it's obvious what
  // feeds the scanner, and so build tools don't waste time walking
  // node_modules/.next/public.
  content: [
    "./app/**/*.{js,jsx}", // route pages + layouts (App Router)
    "./components/**/*.{js,jsx}", // shared UI (Navbar, AppShell, Dashboard, ...)
    "./context/**/*.{js,jsx}", // AuthContext (SignedIn/SignedOut render classes)
    "./assets/**/*.{js,jsx}", // dummyStyles.js — the class-name string source of truth
    "./lib/**/*.{js,jsx}", // small helpers; included for completeness
  ],

  theme: {
    extend: {
      // AppShell's header CTA button (components/AppShell.jsx) switches between
      // "Create Invoice" and "Create" with `xs:inline` / `xs:hidden`, but Tailwind
      // has no `xs` breakpoint out of the box. 480px matches the mobile cutoff
      // already used for the print-preview layout in app/globals.css, so it's
      // consistent with the one "small mobile" line this codebase already draws.
      screens: {
        xs: "480px",
      },

      // The primary CTA gradient (`from-blue-600 to-indigo-600`) is repeated
      // ~17 times across dummyStyles.js (buttons, active nav links, totals).
      // Aliased here as `brand`/`brand-dark` so a future rename only touches
      // one place; existing components keep working unchanged either way.
      colors: {
        brand: {
          DEFAULT: "#2563eb", // Tailwind's blue-600
          dark: "#4338ca", // Tailwind's indigo-700
        },
        // "Paper on the desk" palette (docs/frontend.md § Design tokens)
        desk: { DEFAULT: "#EEF2F8", deep: "#E2E8F2" },
        paper: "#FFFFFF",
        line: "#E2E7F0",
        ink: { DEFAULT: "#1C2442", soft: "#4A5478", faint: "#8A93AE" },
        ultra: { DEFAULT: "#3346F0", dark: "#1F2FC2", soft: "#E8EBFE" },
        highlighter: { DEFAULT: "#FFE45C", soft: "#FFF4B8" },
        stamp: {
          paid: "#1E9E6A",
          "paid-ink": "#146B48",
          "paid-bg": "#E3F5EC",
          "paid-soft": "#5EE0A8",
          late: "#E5484D",
          "late-ink": "#B4262B",
          "late-bg": "#FDECEC",
          "late-soft": "#FF8A8E",
          soon: "#E8A317",
          "soon-ink": "#8A5A00",
          "soon-bg": "#FDF3DC",
        },
      },

      // Bricolage Grotesque (headings) and Atkinson Hyperlegible (everything
      // else). Use `font-display` for headings; body text inherits `font-body`.
      fontFamily: {
        // Loaded with next/font in app/layout.jsx, exposed as CSS variables.
        display: ["var(--font-display)", "ui-sans-serif", "system-ui", "sans-serif"],
        body: ["var(--font-body)", "ui-sans-serif", "system-ui", "sans-serif"],
      },

      // Tailwind's default box-shadow scale stops at `shadow-2xl`, but
      // `hover:shadow-3xl` is used twice in dummyStyles.js (Hero's primary
      // button and the hero demo card) — without this, both currently
      // compile to nothing and the hover has no effect at all.
      boxShadow: {
        "3xl": "0 35px 60px -15px rgba(0, 0, 0, 0.3)",
        // Layered, ink-tinted shadows (light from above, like paper on a desk).
        soft: "0 1px 2px rgba(28,36,66,.06), 0 4px 12px rgba(28,36,66,.06)",
        card: "0 1px 2px rgba(28,36,66,.06), 0 8px 24px rgba(28,36,66,.08)",
        paper: "0 1px 1px rgba(28,36,66,.05), 0 4px 8px rgba(28,36,66,.06), 0 24px 48px rgba(28,36,66,.12)",
        lift: "0 2px 4px rgba(28,36,66,.08), 0 16px 40px rgba(28,36,66,.22)",
        press: "0 2px 0 #1F2FC2",
      },

      // Not referenced anywhere yet — the default scale (up to `rounded-3xl`)
      // covers every card/button in this app today. Added as a real, working
      // token in case a future design (e.g. an even softer modal or hero
      // panel) wants a bigger radius than `rounded-3xl` without another trip
      // through this file.
      borderRadius: {
        "4xl": "2rem",
      },

      // Also unused today: AppShell's mobile drawer and sticky header sit at
      // z-40/z-50 (both in Tailwind's default scale already). These two
      // extra steps exist for whatever eventually needs to stack above them
      // — a toast, a confirm dialog, a tooltip — without picking an
      // arbitrary `z-[9999]` at the call site.
      zIndex: {
        60: "60",
        70: "70",
      },

      // New, unused utilities — `app/globals.css` already hand-writes the
      // `animate-blob` / `animate-float-*` / `animate-pulse-slow` keyframes
      // this project actually uses, so those are deliberately *not*
      // duplicated here (that would just create two competing definitions
      // of the same class). `fade-in` and `slide-up` are real, working
      // Tailwind animations nothing currently applies.
      keyframes: {
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "slide-up": {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.4s ease-out",
        "slide-up": "slide-up 0.4s ease-out",
      },
    },
  },

  plugins: [],
};
