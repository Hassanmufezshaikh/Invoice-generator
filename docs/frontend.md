# Frontend

Next.js 16 App Router, React 19, plain JavaScript, Tailwind 3. **Next.js 16 differs from older versions.** Read the relevant guide in `frontend/node_modules/next/dist/docs/` before using a Next API you haven't checked in this repo (`frontend/AGENTS.md`). `@/` resolves to `frontend/`.

## Routes → components

Route files under `app/` are thin wrappers. Logic and markup live in `components/`.

| Route | Component | Notes |
|---|---|---|
| `/` | `Navbar`, `Hero`, `Features`, `Pricing`, `Footer` | public landing page |
| `/login`, `/signup` | inline in the page | `login` reads `?from=` to redirect back |
| `/app`, `/app/dashboard` | `Dashboard` | KPIs + recent invoices |
| `/app/invoices` | `Invoices` | list, filters, delete, **AI generate modal** (`AiInvoiceModal`) |
| `/app/invoices/new`, `/app/create-invoice`, `/app/invoices/[id]/edit` | `CreateInvoice` | create vs. edit chosen by `useParams().id` |
| `/app/invoices/[id]`, `/app/invoices/[id]/preview` | `InvoicePreview` | printable view (print CSS in `app/globals.css`) |
| `/app/business` | `BusinessProfile` | multipart upload of logo/stamp/signature |

`app/app/layout.jsx` is the auth gate and wraps every `/app/*` page in `AppShell` (sidebar and header). Add a new app page under `app/app/<name>/page.jsx` and a nav link in `components/AppShell.jsx`.

## Patterns every data component repeats

Copy these from a sibling component. The only shared API helper is `lib/apiFetch.js`.

- **Client component:** `"use client"` at the top. Everything that fetches runs on the client.
- **API calls:** always `apiFetch(`${API_BASE}/api/...`, options)` from `@/lib/apiFetch`, never bare `fetch`. It sends the httpOnly session cookie (`credentials: "include"`) and the `X-Requested-With` CSRF header; without that header the API answers 403 on POST/PUT/DELETE. Don't add an `Authorization` header. A local `obtainToken` callback around `useAuth().getToken` is still used as a "signed in?" check (it returns a placeholder, not the JWT).
- **`API_BASE`** is a local constant (`"http://localhost:4000"`; `Dashboard` calls it `API_BASE_URL`).
- **`resolveImageUrl`** (duplicated in several components) rewrites `localhost` and relative `/uploads/...` URLs onto `API_BASE`. Pass every logo, stamp or signature URL through it before rendering.
- **`normalizeInvoiceFromServer`** (in `Invoices.jsx`) sets `id = invoiceNumber || _id` and merges the `*DataUrl` / `*Url` / bare image aliases.
- **Passing data between pages:** `setNavState(id, obj)` before `router.push`, and `getNavState(id)` on the target page (`lib/navState.js`, sessionStorage, read once). Always fall back to a server fetch.
- **Feedback:** `alert()` / `confirm()` and inline error state. There is no toast library.

## Styling

- Class strings live in `assets/dummyStyles.js`, one exported object per component (`dashboardStyles`, `invoicePreviewStyles`, …), and are used as `className={dashboardStyles.card}`. Add new styles there, under the matching object.
- Custom tokens in `tailwind.config.js`: `xs` breakpoint (480px), `shadow-3xl`, `brand` / `brand-dark` colours, `rounded-4xl`, `z-60` / `z-70`, `animate-fade-in` / `animate-slide-up`.
- `app/globals.css` holds hand-written keyframes (`animate-blob`, `animate-float-*`, `animate-pulse-slow`) and the print/preview layout.
- Icons come from `lucide-react`.

## Lint

`cd frontend && npm run lint` (ESLint 9 flat config, `eslint-config-next/core-web-vitals`).
