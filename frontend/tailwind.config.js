/** @type {import('tailwindcss').Config} */
module.exports = {
  // Light only: the redesign has no dark theme, so `dark:` variants never apply.
  darkMode: "class",

  // Every folder that contains Tailwind classes. Listed explicitly so the
  // scanner never walks node_modules, .next or public.
  content: [
    "./app/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}",
    "./context/**/*.{js,jsx}",
    "./assets/**/*.{js,jsx}", // dummyStyles.js: the class-string source of truth
    "./lib/**/*.{js,jsx}",
  ],

  theme: {
    extend: {
      // "Paper on the desk" palette (docs/frontend.md § Styling).
      colors: {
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
      // else), loaded with next/font in app/layout.jsx as CSS variables.
      fontFamily: {
        display: ["var(--font-display)", "ui-sans-serif", "system-ui", "sans-serif"],
        body: ["var(--font-body)", "ui-sans-serif", "system-ui", "sans-serif"],
      },

      // Layered, ink-tinted shadows (light from above, like paper on a desk).
      boxShadow: {
        soft: "0 1px 2px rgba(28,36,66,.06), 0 4px 12px rgba(28,36,66,.06)",
        card: "0 1px 2px rgba(28,36,66,.06), 0 8px 24px rgba(28,36,66,.08)",
        paper: "0 1px 1px rgba(28,36,66,.05), 0 4px 8px rgba(28,36,66,.06), 0 24px 48px rgba(28,36,66,.12)",
        lift: "0 2px 4px rgba(28,36,66,.08), 0 16px 40px rgba(28,36,66,.22)",
        press: "0 2px 0 #1F2FC2",
      },
    },
  },

  plugins: [],
};
