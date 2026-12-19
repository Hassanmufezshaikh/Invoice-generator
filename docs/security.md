# Security

What protects the app, and what to keep doing when changing it.

## In place

| Area | Protection | Where |
|---|---|---|
| Secrets | `JWT_SECRET` is required (server exits without it, warns under 32 chars). `.env` is git-ignored; only `.env.example` (placeholders) is committed | `middleware/requireAuth.js`, `.gitignore` |
| Sessions | JWTs signed and verified with HS256 only; `sub` must be present. Stored only in an `HttpOnly`, `SameSite=Strict` cookie (`Secure` off localhost, 7 days), never in `localStorage` or a response body, so XSS can't read it. `POST /api/auth/logout` clears it | `middleware/requireAuth.js`, `controllers/authController.js` |
| CSRF | POST/PUT/PATCH/DELETE under `/api` need `X-Requested-With: XMLHttpRequest` and, if an `Origin` is sent, it must equal `CORS_ORIGIN`; otherwise 403. CORS allows only that exact origin with credentials | `csrfProtection` in `middleware/security.js`, `server.js`, `frontend/lib/apiFetch.js` |
| Passwords | bcrypt, 12 rounds; 8–72 bytes on sign-up; login compares against a dummy hash for unknown emails, so timing doesn't reveal which emails exist | `controllers/authController.js` |
| Brute force / abuse | Rate limits: 1000 req / 15 min per IP on `/api`, 20 / 15 min on login + register, 30 / hour on AI generation, 5 / hour on the public waitlist |
| Admin and modules | Admins come only from the `ADMIN_EMAILS` env list (no in-app way to become one); `requireAdmin` re-reads the email from the database and answers 404 to non-admins. Module changes accept only known names with booleans and are logged. A switched-off module answers 404 on its whole API, not just in the UI | `lib/admin.js`, `middleware/requireAdmin.js`, `lib/modules.js` |
| Paperwork data | Owner-scoped like invoices; totals and net pay computed by the server; employee bank accounts reduced to the last 4 digits; signature images limited to PNG/JPG/WEBP/GIF data URLs under ~300 KB, on a 1 MB body limit for `/api/paperwork` | `controllers/paperworkController.js`, `server.js` | `middleware/security.js` |
| NoSQL injection | Query params must be strings; body text fields go through `cleanString`; ids are strings | controllers |
| Regex injection / ReDoS | `search` is escaped before `$regex` and capped at 100 chars | `getInvoices` |
| Access control | Every invoice and profile lookup includes `owner`; another user's record returns 404 (no existence leak) | controllers |
| Stored XSS via images | Image fields accept only http(s) URLs or base64 PNG/JPG/WEBP/GIF data URLs (no `javascript:`, no SVG) | `safeImageUrl` |
| Uploads | Images only, checked by MIME **and** file signature; random 128-bit file names; 5 MB, max 3 files; served with `nosniff` and a sandbox CSP | `routes/businessProfileRouter.js`, `server.js` |
| Request size | 100 KB JSON by default, 20 MB only on `/api/invoices` (base64 images) | `server.js` |
| Headers | helmet on the API; CSP, `X-Frame-Options: DENY`, `nosniff`, Referrer- and Permissions-Policy on the frontend | `server.js`, `frontend/next.config.js` |
| Error leakage | 500s never include `err.message`; Gemini key/quota problems are logged, not shown to users; a final error handler returns JSON | everywhere |
| AI prompt | Max 5000 chars; user text is fenced in `<user_input>` and the model is told to treat it as data; non-object output is rejected | `routes/aiInvoiceRouter.js` |
| Supply chain | The malicious `@motionquill-tools/easing-parser-utils` package is removed (see CLAUDE.md). New packages need owner sign-off; install with `--ignore-scripts` when possible | |

## Known gaps (not fixed yet)

- **No token revocation.** Tokens live 7 days; logout clears the cookie but a token copied earlier stays valid until it expires. Changing `JWT_SECRET` signs everyone out.
- **`Authorization: Bearer` is still accepted** next to the cookie, for scripts and older clients. Bearer requests still need the CSRF header on writes. Drop the header path once nothing uses it.
- **XSS can still act as the user** while the page is open (it can call the API with the cookie); it just can't take the token away.
- **Uploads are public.** Anyone with a file's URL can load it (names are unguessable). Old files are never deleted.
- **Rate limits are per process** (in-memory). Use a shared store if you run several instances; set `TRUST_PROXY` behind a proxy.
- **HTTP only in dev.** Production must run behind HTTPS (then add HSTS and `upgrade-insecure-requests`).
- **CSP allows `'unsafe-inline'` scripts** because Next injects inline scripts. Nonces would remove that but force dynamic rendering.
- **Sign-up reveals registered emails** (409). Standard trade-off for a clear error.
- **Plan limits are enforced only in the browser.** `POST /api/recovery/start` records which invoice used the free pack, but the interest, notice and filing pack are rendered on the client, so a user who edits the page can see them anyway. Fine while there is no payment; when checkout arrives, render paid documents on the server or accept the leak.
- **Module switches take up to a minute to reach public pages** (cached server fetch), and `GET /api/modules` is public: it reveals which modules exist, nothing more.
- **Paperwork PAN/UAN are stored in plain text.** They are the user's own staff records, owner-scoped; consider field encryption if the app ever stores them at scale.
- **`POST /api/waitlist` is public.** It only stores an email per feature (no confirmation mail), behind a 5/hour/IP limit. Someone can add other people's addresses; don't email the list without a double opt-in.
- `nodemon` (dev only) pulls a `minimatch` with a moderate ReDoS advisory. Not shipped; fixed by a future nodemon release.
