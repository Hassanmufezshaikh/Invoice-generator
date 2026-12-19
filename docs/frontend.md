# Frontend

Next.js 16 App Router, React 19, plain JavaScript, Tailwind 3. **Next.js 16 differs from older versions.** Read the relevant guide in `frontend/node_modules/next/dist/docs/` before using a Next API you haven't checked in this repo (`frontend/AGENTS.md`). `@/` resolves to `frontend/`.

## Routes → components

Route files under `app/` are thin wrappers. Logic and markup live in `components/`.

| Route | Component | Notes |
|---|---|---|
| `/` | `Navbar`, `Hero`, `Features`, `Pricing`, `Footer` | public landing page |
| `/login`, `/signup` | inline in the page | `login` reads `?from=` to redirect back. Metadata lives in each folder's `layout.jsx` because the pages are client components |
| `/blog`, `/blog/[slug]` | inline in the page | static articles from `lib/blog.js`, built ahead of time (`generateStaticParams`, `dynamicParams = false`) |
| `/app`, `/app/dashboard` | `Dashboard` | "You're owed" sentence, welcome checklist, 30-day timeline, recent invoices |
| `/app/invoices` | `Invoices` | list, filter chips, search, sort, Mark paid, Bill again, undoable delete, **AI generate modal** (`AiInvoiceModal`, also opened by `?ai=1`) |
| `/app/invoices/new`, `/app/create-invoice`, `/app/invoices/[id]/edit` | `CreateInvoice` | form plus live `InvoicePaper`; create vs. edit chosen by `useParams().id`; Ctrl+S saves; per-invoice accent colour (`AccentPicker`) and a "No GST" shortcut |
| `/app/invoices/[id]`, `/app/invoices/[id]/preview` | `InvoicePreview` | printable view, status history, "Email the invoice", A4/Letter, and the `GetPaidPanel` (reminder timeline, English/Hindi message, WhatsApp/email/copy, Mark as sent) for saved unpaid invoices |
| `/app/business` | `BusinessProfile` | multipart upload of logo/stamp/signature, accent colour, live sample, Udyam number and enterprise type |
| `/app/get-paid` | `GetPaid` | every unpaid invoice, most late first, with the next reminder and MSMED interest; "Chase today" filter |
| `/app/invoices/[id]/notice` | `DemandNotice` | printable demand notice for one client's unpaid ₹ invoices. Behind the recovery pack (`RecoveryGate`) |
| `/app/invoices/[id]/samadhaan` | `SamadhaanPack` | copy-ready details and reminder log for a delayed-payment application on the MSME ODR portal (micro/small only). Behind the recovery pack |
| `/app/admin` | `AdminModules` | admins only (`user.isAdmin`): one switch per module |
| `/app/quotes`, `/app/quotes/new`, `/app/quotes/[id]`, `/app/quotes/[id]/edit` | `paperwork/QuoteList`, `QuoteEditor`, `QuoteView` | quotations on `InvoicePaper kind="quote"`; status, convert to invoice, print |
| `/app/rent-receipts`, `…/new`, `…/[id]` | `paperwork/RentReceiptList`, `RentReceiptForm mode="app"` | saved receipt sets |
| `/app/salary-slips`, `…/new`, `…/[id]`, `/app/employees` | `paperwork/SalarySlipList`, `SalarySlipEditor`, `Employees` | slips by month, batch (Pro), payslip preview. Pages using `useSearchParams` are wrapped in `<Suspense>` |
| `/rent-receipt-generator` | `paperwork/RentReceiptForm mode="public"` | public, no sign-up, nothing uploaded |
| `/client-not-paying` | `LatePaymentCalculator` | public MSMED interest calculator, no API calls except the optional waitlist |

**Modules.** Feature modules (`getPaid`, `paperwork`) can be switched off by an admin. Wrap a module's pages in `<ModuleGate module="…">` (it shows "Page not found" while the module is off; `module="admin"` checks `user.isAdmin`), give its nav item `module: "…"` in `AppShell`'s `NAV`, and check `useModules().isOn("…")` before showing its cards or panels. Public server pages call `getModulesServer()` (`lib/modulesServer.js`) and `notFound()`; that answer is cached for 60 s, so a public page appears or disappears up to a minute after the switch (and the first request after that may still get the old page).

`app/app/layout.jsx` is the auth gate and wraps every `/app/*` page in `AppShell` (sidebar, header, sound toggle and the Ctrl/⌘+K `CommandPalette`). Add a new app page under `app/app/<name>/page.jsx` and a nav link in `components/AppShell.jsx`.

## SEO

Everything public is rendered on the server so crawlers get full HTML.

| What | Where |
|---|---|
| Site URL, name, description, keywords; `absoluteUrl`, `pageOpenGraph`, `jsonLdString` | `lib/site.js`. Set `NEXT_PUBLIC_SITE_URL` to the public address at build time |
| Default title template, description, canonical, Open Graph, Twitter, robots | `metadata` in `app/layout.jsx`; each public page overrides `title`, `description`, `alternates.canonical` and `openGraph` (always via `pageOpenGraph`, because a page's `openGraph` replaces the layout's instead of merging) |
| `/sitemap.xml`, `/robots.txt` | `app/sitemap.js`, `app/robots.js`. `/app/` and `/login` are disallowed; `/app/*` also sends `X-Robots-Tag: noindex` (`next.config.js`) |
| `/llms.txt`, `/llms-full.txt` | `app/llms.txt/route.js`, `app/llms-full.txt/route.js` ([llmstxt.org](https://llmstxt.org) format, built statically) |
| JSON-LD (Organization, WebSite, SoftwareApplication, FAQPage, Blog, BlogPosting, BreadcrumbList) | `lib/structuredData.js`, rendered with `components/seo/JsonLd.jsx` |
| Share images | `app/opengraph-image.jsx` and `app/blog/[slug]/opengraph-image.jsx`, drawn by `lib/ogImage.jsx` with the built-in `next/og` |
| Blog posts, FAQ | `lib/blog.js` (`POSTS`), `lib/faq.js` (`FAQ`). Adding a post there updates the blog, sitemap, llms files and JSON-LD |

Keep FAQ answers and `llms.txt` facts true to what the app does; pricing in them mirrors `components/Pricing.jsx`.

## Shared modules

Use these instead of writing a local copy.

| Module | What it gives you |
|---|---|
| `lib/api.js` | `API_BASE` (from `NEXT_PUBLIC_API_BASE`, default `http://localhost:4000`) and a re-export of `apiFetch` |
| `lib/apiFetch.js` | `fetch` with the session cookie and the `X-Requested-With` CSRF header |
| `lib/images.js` | `resolveImageUrl`: rewrites `localhost` and relative `/uploads/...` URLs onto `API_BASE` |
| `lib/format.js` | `formatMoney`, `parseDate`, `formatDate`, `todayISO`, `addDaysISO`, `daysFromToday`, `dueInfo` (label + tone for a due date), `isOutstanding` |
| `lib/invoice.js` | `computeTotals`, `toNumericItems`, `toNumericTax`, `normalizeClient`, `normalizeProfile`, `useBusinessProfile()`, `paperData(invoice, profile)` (input for `InvoicePaper`), `aiFieldsFrom(ai)` |
| `lib/useInvoiceActions.js` | `invoiceKey(inv)`, and `useInvoiceActions({onChange})` → `setStatus` (optimistic, undo toast, sound, first-paid confetti) and `deleteWithUndo` (the DELETE is sent only when the toast closes without Undo) |
| `lib/motion.js` | `useReducedMotion`, `prefersReducedMotion`, `useSpringNumber` |
| `lib/sound.js` | Web Audio sounds, off by default (`localStorage` key `pti_sound`) |
| `lib/storedFlag.js` | `useStoredFlag(key)`: a boolean kept in `localStorage` |
| `lib/reminders.js` | reminder `STAGES` (−3 … +45 days from due), `reminderPlan(inv)`, `reminderText(stage, "en"\|"hi", data, {interest})`, `whatsappLink`, `mailtoLink`, `newInvoiceMail`. The Hindi templates need a native speaker's review before launch |
| `lib/msmeInterest.js` | `BANK_RATE` (RBI Bank Rate with the date it was checked: update it when the RBI changes it), `appointedDay`, `msmeInterest` (s.16: 3× Bank Rate, monthly rests), `msmeEligibility` |
| `lib/recovery.js` | `useRecoveryAccess(invoiceId)`, `startRecovery`, `recoveryStatus`, `joinWaitlist` |
| `lib/modules.js` | `useModules()` → `{modules, loading, isOn}` (shared store, `null` until loaded), `loadModules`, `setModulesState` |
| `lib/paperwork.js` | `pw` (list/get/save/remove/post for `/api/paperwork`), `usePaperList`, `usePaperDoc`, month helpers, `rupeesInWords` (lakh/crore) |
| `components/paperwork/common.jsx` | `PageHeader`, `ListShell`, `Missing`, `Field`, `AmountRows`, `StatusPill` |
| `lib/brandColor.js` | `sampleBrandColor(src)`: the main colour of a logo, as `#RRGGBB` |
| `components/paper/InvoicePaper.jsx` | the invoice sheet used by the editor, the preview, the profile sample and the landing hero |
| `components/fx/` | `Toaster` (`useToast()`), `Stamp`, `confetti`, `Boop`, `SoundToggle` |
| `components/DueChip.jsx` | coloured "Due in 3 days" / "5 days late" chip |
| `components/UpgradeCard.jsx` | free-pack / locked / waitlist card for the paid recovery features |
| `components/DemandNotice.jsx` (named exports) | `useRecoveryCase(id)`, `claimRows`, `RecoveryGate`, `CaseMissing`, shared with the filing pack |

Invoices changed elsewhere (palette, row buttons) announce it with `window.dispatchEvent(new CustomEvent("invoices:changed"))`; lists listen for it and refetch.

## Patterns every data component repeats

Copy these from a sibling component.

- **Client component:** `"use client"` at the top. Everything that fetches runs on the client.
- **API calls:** always `apiFetch(`${API_BASE}/api/...`, options)` from `@/lib/api`, never bare `fetch`. It sends the httpOnly session cookie (`credentials: "include"`) and the `X-Requested-With` CSRF header; without that header the API answers 403 on POST/PUT/DELETE. Don't add an `Authorization` header. A local `obtainToken` callback around `useAuth().getToken` is still used as a "signed in?" check (it returns a placeholder, not the JWT).
- **Images:** pass every logo, stamp or signature URL through `resolveImageUrl` before rendering.
- **URLs use the invoice number** (`/app/invoices/<invoiceNumber>`), and `setNavState` keys match the URL id.
- **Passing data between pages:** `setNavState(id, obj)` before `router.push`, and `getNavState(id)` on the target page (`lib/navState.js`, sessionStorage, read once). Always fall back to a server fetch.
- **Feedback:** `useToast()` from `components/fx/Toaster`, never `alert()` / `confirm()`. Destructive actions are undoable: do the change on screen at once, offer Undo in the toast, and send the request when the toast closes (see `deleteWithUndo`).

## Styling

Light theme only ("paper on the desk"): the invoice is a sheet of paper on a cool blue-grey desk.

- Class strings live in `assets/dummyStyles.js`, one exported object per component (`dashboardStyles`, `invoicePreviewStyles`, …), used as `className={s.card}`. Add new styles there, under the matching object.
- Tokens in `tailwind.config.js`: colours `desk` `#EEF2F8`, `paper`, `ink` `#1C2442` (+ `ink-soft`, `ink-faint`), `line`, `ultra` `#3346F0` (primary), `highlighter` `#FFE45C` (AI-filled fields only), `stamp-paid` / `stamp-late` / `stamp-soon` (+ `-bg`, `-ink`); ink-tinted `shadow-soft` / `shadow-lift`; fonts `font-display` (Bricolage Grotesque) and the body font Atkinson Hyperlegible, loaded with `next/font` in `app/layout.jsx`.
- `app/globals.css` holds the `.paper` surface, the highlighter and stamp keyframes, the reduced-motion rule (all animation off), and the `@media print` rules for `#print-area`. The preview sets `@page` size (A4 / Letter) with an inline style.
- Write copy in sentence case, from the user's side ("Mark paid", "Bill again"). Motion answers a user action; anything animated must still work with `prefers-reduced-motion`.
- Icons come from `lucide-react`.

## Lint

`cd frontend && npm run lint` (ESLint 9 flat config, `eslint-config-next/core-web-vitals`).
