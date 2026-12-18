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
  │  fetch(`${API_BASE}/api/...`, { Authorization: Bearer <token> })
  ▼
Express  server.js ── /api/auth             → authRouter → authController
                   ── /api/invoices         → requireAuth → invoiceController
                   ── /api/businessProfile  → requireAuth → multer → businessProfileController
                   ── /api/ai               → aiInvoiceRouter (Gemini, no auth)
                   ── /uploads/*            → static files from backend/uploads/
  ▼
MongoDB (users, invoices, businessprofiles)
```

## Auth, end to end

1. `/signup` or `/login` calls `register` / `login` in `frontend/context/AuthContext.jsx`.
2. The backend returns `{ token, user }`. The token is a JWT `{ sub: userId, email }` that lasts 7 days, signed with `JWT_SECRET`.
3. The token is stored in `localStorage["token"]` and checked on load via `GET /api/auth/me`.
4. Components get it with `const { getToken } = useAuth()` and send `Authorization: Bearer`.
5. `backend/middleware/requireAuth.js` verifies it and sets `req.userId`. Each document's `owner` field holds that user id as a string.
6. `frontend/app/app/layout.jsx` guards every `/app/*` route on the client.

The app was migrated off Clerk. `AuthContext` keeps a Clerk-shaped API (`getToken(opts)`, `SignedIn`, `SignedOut`, `signOut`), and `getToken` ignores its arguments. Keep that shape, because every component calls `getToken({ template: "default" })` and `getToken({ forceRefresh: true })`.

## Cross-cutting conventions

- **The API address is hard-coded in many places.** `http://localhost:4000` appears in `AuthContext.jsx`, each data component (`Dashboard`, `Invoices`, `CreateInvoice`, `InvoicePreview`, `BusinessProfile`) and the backend controllers, which build absolute upload URLs. `http://localhost:5173` is hard-coded as the CORS origin in `server.js`. Changing a host or port means editing all of them: `grep -rn "localhost:4000\|localhost:5173" backend frontend --include=*.js --include=*.jsx`.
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
