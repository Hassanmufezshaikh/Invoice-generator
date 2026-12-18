# Architecture

PromptToInvoice is two independent npm packages that talk over HTTP only:

| Part | Stack | Port | Entry |
|---|---|---|---|
| `backend/` | Express 5, Mongoose 9, ESM, JWT, `@google/genai` | 4000 | `backend/server.js` |
| `frontend/` | Next.js 16 App Router, React 19, Tailwind 3, plain JS | 5173 | `frontend/app/layout.jsx` |

The root `package.json` only orchestrates them (`npm run dev` uses `concurrently`).

## Request flow

```
Browser (Next.js client components)
  │  apiFetch(`${API_BASE}/api/...`)  → credentials: "include" (httpOnly "token" cookie)
  │                                     + X-Requested-With: XMLHttpRequest (CSRF check)
  ▼
Express  server.js ── csrfProtection on every POST/PUT/PATCH/DELETE under /api
                   ── /api/auth             → authRouter → authController
                   ── /api/invoices         → requireAuth → invoiceController
                   ── /api/businessProfile  → requireAuth → multer → businessProfileController
                   ── /api/ai               → aiInvoiceRouter (Gemini, no auth)
                   ── /uploads/*            → static files from backend/uploads/
  ▼
MongoDB (users, invoices, businessprofiles)
```

## Auth, end to end

1. `/signup` or `/login` calls `register` / `login` in `frontend/context/AuthContext.jsx`.
2. The backend signs a JWT `{ sub: userId, email }` (HS256, 7 days, `JWT_SECRET`) and sets it as the **`token` cookie**: `HttpOnly`, `SameSite=Strict`, `Path=/`, `Max-Age` 7 days, and `Secure` unless the API is reached on `localhost`/`127.0.0.1`. The JSON body is only `{ success, user }`; the JWT never reaches page JavaScript, so an XSS can't steal it.
3. On load, `AuthContext` calls `GET /api/auth/me`; the browser sends the cookie, and a 200 means signed in. Nothing is kept in `localStorage` (an old `localStorage["token"]` is deleted on load).
4. Every API call goes through `frontend/lib/apiFetch.js`, which adds `credentials: "include"` and `X-Requested-With: XMLHttpRequest`.
5. `backend/middleware/requireAuth.js` reads the `token` cookie (falling back to an `Authorization: Bearer` header, still accepted for scripts) and sets `req.userId`. Each document's `owner` field holds that user id as a string.
6. **CSRF:** `csrfProtection` (`middleware/security.js`) rejects any POST/PUT/PATCH/DELETE under `/api` with 403 unless it carries `X-Requested-With: XMLHttpRequest`, and rejects any request whose `Origin` header isn't `CORS_ORIGIN`. A form or "simple" cross-origin request can't add that header, and a fetch that tries to fails the CORS preflight. CORS uses the exact origin `CORS_ORIGIN` (default `http://localhost:5173`) with `credentials: true`.
7. Logout calls `POST /api/auth/logout`, which clears the cookie. JWTs are stateless, so a copied token stays valid until it expires.
8. `frontend/app/app/layout.jsx` guards every `/app/*` route on the client.

The app was migrated off Clerk. `AuthContext` keeps a Clerk-shaped API (`getToken(opts)`, `SignedIn`, `SignedOut`, `signOut`), and `getToken` ignores its arguments. Since the JWT now lives in an httpOnly cookie, `getToken` returns the placeholder `"cookie-session"` when signed in and `null` otherwise; components only use it as a "signed in?" check. Keep that shape, because every component calls `getToken({ template: "default" })` and `getToken({ forceRefresh: true })`.

## Cross-cutting conventions

- **The API address lives in two places.** The frontend reads `API_BASE` from `lib/api.js` (`NEXT_PUBLIC_API_BASE`, default `http://localhost:4000`; the CSP in `next.config.js` uses the same variable). The backend controllers hard-code `http://localhost:4000` to build absolute upload URLs. `http://localhost:5173` is the default CORS / CSRF origin (`ALLOWED_ORIGIN` in `middleware/security.js`, overridable with `CORS_ORIGIN`). Changing a host or port means editing all of them: `grep -rn "localhost:4000\|localhost:5173" backend frontend --include=*.js --include=*.jsx`.
- **Invoice ids in URLs are invoice numbers.** The frontend's `normalizeInvoiceFromServer` sets `id = invoiceNumber || _id`, so routes look like `/app/invoices/INV-123456-000123/edit`. The backend accepts either a 24-hex ObjectId or an invoice number for `:id`.
- **Totals belong to the server.** The client sends `subtotal` / `tax` / `total`, but the backend ignores them and recomputes from `items` and `taxPercent`.
- **Legacy field aliases** are accepted on both sides (`fromGst`→`fromTaxId`, `gst`→`taxId`, `logo`→`logoDataUrl`, `aiSource`→`notes`, `client` as a string). They are left over from an earlier India-GST version. Keep them when changing payloads.
- **Response shape:** `{ success: boolean, data?, message?, detail? }`.
- **No tests, no TypeScript.** See [verification.md](verification.md) for how to check a change.

## Leftovers from earlier versions

- Clerk → custom JWT (see above).
- Vite + react-router → Next.js. `frontend/lib/navState.js` replaces router `state`, and `dummyStyles.js` comments still mention `src/assets/`.
- India GST → US/EU tax ID. The frontend still defaults `taxPercent` to **18** in `CreateInvoice` and `InvoicePreview`, while the backend defaults to **0**.

Details: [backend.md](backend.md) · [frontend.md](frontend.md) · [data-model.md](data-model.md) · [ai-generation.md](ai-generation.md)
