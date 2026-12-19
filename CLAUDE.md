# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Run from the repo root unless noted.

- `npm run install:all`: install root, `backend/` and `frontend/` dependencies
- `npm run dev`: start backend (:4000) and frontend (:5173) together
- `cd backend && npm run dev`: backend only, with nodemon. Start it from inside `backend/`, because `uploads/` resolves from `process.cwd()`
- `cd frontend && npm run lint` / `npm run build`

There are no tests. To check a change, follow [docs/verification.md](docs/verification.md), which has curl smoke tests and the frontend checks.

Backend env (`backend/.env`, see `.env.example`): `JWT_SECRET`, `MONGODB_URI` (defaults to local Mongo), `GEMINI_API_KEY`, optional `PORT` (default 4000). Frontend env is optional: `NEXT_PUBLIC_API_BASE` (default `http://localhost:4000`), read at build time by `lib/api.js` and the CSP in `next.config.js`; `NEXT_PUBLIC_SITE_URL` (default `http://localhost:5173`), the public address used for canonical URLs, the sitemap and `llms.txt` (see the SEO section of docs/frontend.md).

## Next.js 16

The frontend's Next.js version postdates your training data (`frontend/AGENTS.md`). Before writing Next-specific code, read the relevant guide in `frontend/node_modules/next/dist/docs/`.

## Shape of the system

Express 5 + Mongoose (ESM) API in `backend/`. Next.js App Router client app (plain JS, Tailwind 3) in `frontend/`. They talk over HTTP only, with a custom JWT in an httpOnly `token` cookie; every call goes through `frontend/lib/apiFetch.js` (`credentials: "include"` + the `X-Requested-With` CSRF header). Gemini generates invoice JSON from free text.

Things that span files and bite:

- The frontend gets the API address from `API_BASE` in `frontend/lib/api.js`. The backend controllers still hard-code `http://localhost:4000` for upload URLs. Change both together.
- Invoice ids in frontend URLs are **invoice numbers**. The backend accepts either an ObjectId or an invoice number.
- Field names differ between the business profile, the invoice and the multer upload fields. See the mapping in docs/data-model.md.
- The server recomputes invoice totals and ignores the ones the client sends.
- Leftovers from a Clerk → JWT and Vite → Next migration are deliberate shims: the Clerk-shaped `useAuth()`, `lib/navState.js`, and legacy field aliases. Keep them.

## Docs (read the one that matches the task)

- [docs/architecture.md](docs/architecture.md): request and auth flow, cross-cutting conventions, migration leftovers
- [docs/backend.md](docs/backend.md): endpoints, controller pattern, known backend bugs
- [docs/security.md](docs/security.md): protections in place (auth, rate limits, input cleaning, uploads, headers) and known gaps. Read before touching auth, queries or uploads
- [docs/frontend.md](docs/frontend.md): route → component map, repeated client patterns, styling via `assets/dummyStyles.js`
- [docs/data-model.md](docs/data-model.md): schemas, profile → invoice field mapping, every place a field appears
- [docs/ai-generation.md](docs/ai-generation.md): Gemini flow (login required), current model list, how the AI invoice is saved

"Get paid" (India): reminders, MSMED Act interest, demand notice, MSME ODR filing pack, and free/pro plans with a waitlist (no checkout yet). Routes and libs are in docs/frontend.md, endpoints in docs/backend.md. Update `BANK_RATE` in `frontend/lib/msmeInterest.js` when the RBI changes its Bank Rate.

Feature modules: an admin (`ADMIN_EMAILS` in `backend/.env`) switches whole modules on or off at `/app/admin`. Currently `getPaid` and `paperwork` (quotations, rent receipts, salary slips; off by default). A new module needs an entry in `backend/lib/modules.js` and `frontend/lib/moduleDefaults.js`, `requireModule` on its routes, and `ModuleGate` / `NAV` `module:` on its pages (docs/frontend.md).

Project skills in `.claude/skills/`: `backend-change`, `frontend-change`, `invoice-data-change` (full-stack field changes), `ai-invoice-generation`.

## Security: malicious dependency (removed 2026-12-10)

This repo shipped with `@motionquill-tools/easing-parser-utils` (a private npm package fetched with the token in `frontend/.npmrc`, now moved to `.npmrc.disabled`) loaded as a Tailwind plugin. It is **confirmed malware**: on every Tailwind config load it POSTs to `216.126.231.70:1224` / `153.75.88.215:1224` (`/debugCheck`), then base64-decodes and runs the response with `new Function('require', …)`. It has been removed from `frontend/package.json` and `tailwind.config.js`. Re-adding it, restoring that `.npmrc`, or adding any plugin or package that runs code at build time needs the owner's explicit sign-off.
