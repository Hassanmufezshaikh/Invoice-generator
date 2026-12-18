# Security

What protects the app, and what to keep doing when changing it.

## In place

| Area | Protection | Where |
|---|---|---|
| Secrets | `JWT_SECRET` is required (server exits without it, warns under 32 chars). `.env` is git-ignored; only `.env.example` (placeholders) is committed | `middleware/requireAuth.js`, `.gitignore` |
| Sessions | JWTs signed and verified with HS256 only; `sub` must be present | `middleware/requireAuth.js` |
| Passwords | bcrypt, 12 rounds; 8–72 bytes on sign-up; login compares against a dummy hash for unknown emails, so timing doesn't reveal which emails exist | `controllers/authController.js` |
| Brute force / abuse | Rate limits: 1000 req / 15 min per IP on `/api`, 20 / 15 min on login + register, 30 / hour on AI generation | `middleware/security.js` |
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

- **Token in `localStorage`.** Any XSS can steal it. Moving to an `httpOnly`, `SameSite` cookie needs CSRF protection and changes every fetch call.
- **No token revocation.** Tokens live 7 days; logout only deletes the client copy. Changing `JWT_SECRET` signs everyone out.
- **Uploads are public.** Anyone with a file's URL can load it (names are unguessable). Old files are never deleted.
- **Rate limits are per process** (in-memory). Use a shared store if you run several instances; set `TRUST_PROXY` behind a proxy.
- **HTTP only in dev.** Production must run behind HTTPS (then add HSTS and `upgrade-insecure-requests`).
- **CSP allows `'unsafe-inline'` scripts** because Next injects inline scripts. Nonces would remove that but force dynamic rendering.
- **Sign-up reveals registered emails** (409). Standard trade-off for a clear error.
- `nodemon` (dev only) pulls a `minimatch` with a moderate ReDoS advisory. Not shipped; fixed by a future nodemon release.
