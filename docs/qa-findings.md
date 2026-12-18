# QA findings: 2026-12-10 (before fixes)

Tested against the live dev server (backend :4000, frontend :5173) with curl and Claude in Chrome, using a throwaway account. The screen recording is `prompttoinvoice-bug-repro-before-fix.gif`, saved to the browser's Downloads folder.

## The 5 reported bugs

| # | Bug | Reproduced? | Evidence |
|---|---|---|---|
| 1 | Create with AI doesn't save | **Yes** | `Invoices.jsx` posts `JSON.stringify(aiInvoice.data)`, which is `undefined`, so `POST /api/invoices` with no body gets **400** "At least one invoice item…". The frontend only `console.error`s it, so the modal just stays open. |
| 2 | Mobile menu covers everything | **Yes** | At 384px the drawer and black backdrop render on page load. Clicking X and clicking the backdrop both leave it open. The overlay in `AppShell.jsx` is never tied to `mobileOpen`. |
| 3 | Logo/stamp/signature "Unexpected field" | **Yes** | The frontend sends `logo`/`stamp`/`signature`, but multer only allows `logoName`/`stampName`/`signatureNameMeta`, so the response is a **500 HTML page with a full server stack trace**. The user sees it in an `alert()`. |
| 4 | Can't type prices with cents | **Yes, and worse than reported** | Typing `19.99` stores **1999** (100× the price). Typing qty `1.5` stores **15**. Clearing the box jumps back to `0`. |
| 5 | AI works without logging in | **Yes** | `POST /api/ai/generate` with no `Authorization` header goes straight to Gemini. |

## New bugs found during testing

| # | Bug | Severity | Evidence |
|---|---|---|---|
| 6 | **The AI model list is out of date** | Critical (AI is fully broken) | Every model in `MODEL_CANDIDATES` (`gemini-2.5-*`) returns 404 "no longer available to new users" with the new API key. `gemini-3.5-flash-lite` and `gemini-flash-lite-latest` work. `gemini-3.5-flash` and `gemini-flash-latest` exist but returned 503 (overloaded) during testing. |
| 7 | AI invoice numbers collide | High (Bug 1 would keep failing after the fix) | The AI makes up `INV-1000…9999` (only 9,000 values), and the duplicate check runs across **all users**, so we got a 409 "Invoice number already exists" on a brand-new account. |
| 8 | `notes` is silently dropped | Medium | Notes sent on create are missing from the response and the preview. `notes` isn't in `invoiceSchema`. |
| 9 | Totals aren't rounded to cents | Medium | The API stores `tax: 25.5192` and `total: 344.5092`. The preview rounds for display, but the stored data and the dashboard sums don't. |
| 10 | Server errors leak stack traces | Medium (security) | Express's default HTML error page exposes file paths and the stack (seen in Bug 3). There's no JSON error handler. |
| 11 | Uploads accept any file type and size | Medium (security) | No `fileFilter` and no `limits`. Uploaded files are served from `/uploads`, so an `.html` upload would be served as a web page. |
| 12 | Tax % input jumps to 0 when cleared | Low | Same pattern as Bug 4 (`Number(value || 0)`). |
| 13 | Mobile menu close button has no label | Low (accessibility) | The X button has no `aria-label`. |

Already listed in `docs/backend.md` and not re-tested: the `"null"` string default for `logoUrl`/`stampUrl`, `success: false.valueOf`, the insecure `JWT_SECRET` fallback, and the 18% vs 0% tax default mismatch.

## Status after fixes (same day)

| # | Fixed? | Checked by |
|---|---|---|
| 1 | ✅ | Chrome: the AI modal saved the invoice with a server number (`INV-570267-…`) and opened the editor. The `/api/ai/generate` response was **stubbed in the browser** because the Gemini key in `.env` was rejected ("API key not valid") at test time. Re-test with a real key. |
| 2 | ✅ | Chrome at 384px: hidden on load; ☰ opens it; X, backdrop, Esc and link taps close it |
| 3 | ✅ | curl and Chrome: `logo`/`stamp`/`signature` save (201, images served as `image/png`). `.html` and files over 5 MB get a 400 with a readable message |
| 4 | ✅ | Chrome: `19.99`, qty `1.5` and an empty box all survive typing. The server stored the numbers `19.99` and `1.5` |
| 5 | ✅ | curl: no token → **401** "Authentication required" |
| 6 | ✅ code / ⚠ unverified live | `MODEL_CANDIDATES` now lists `gemini-3.5-flash-lite`, `gemini-flash-lite-latest` and `gemini-3.5-flash`, which answered with the earlier key. Not re-tested end to end because the current key is invalid |
| 7 | ✅ | The AI template no longer has `invoiceNumber`, and the frontend strips it |
| 10 | partly | Upload errors are now JSON. Other unhandled errors still use Express's HTML page |
| 11 | ✅ | With Bug 3 |
| 12 | ✅ | The tax % box keeps its text while typing |
| 13 | ✅ | The X has `aria-label="Close menu"` |
| 8, 9 | ❌ not fixed | Needs the owner's decision (schema change / rounding rule) |

## Manual test data

### A. Manual invoices (Bug 4)
- **A1:** client "Bright Pixel Studio", bright@pixel.test. Items: "Logo design" 1 × `19.99`, "Brand guide" 2 × `149.50`. Tax 8%. Notes "Thank you!". Expect subtotal **318.99**, tax **25.52**, total **344.51**, and the notes shown.
- **A2:** client "Northwind Cafe". Item "Hosting (months)" `1.5` × `12.75`. Tax 0. Clear the price box: it must stay empty, not 0. Expect total **19.13**.

### B. AI prompts (Bugs 1, 5, 6, 7)
- **B1:** `Invoice Acme Corp (billing@acme.test, 12 Market St, Springfield) for 10 hours of consulting at $120/hour and a $49.99 setup fee. 8% tax, due in 30 days.` Expect 1249.99 + 100.00 = **1349.99**.
- **B2:** `Bill Green Leaf Landscaping, contact Maria Lopez maria@greenleaf.test: lawn mowing 4 visits at 35 each, hedge trimming 1 at 89.50, mulch 6 bags at 7.25. No tax. Due Jan 15 2027.` Expect **273.00**.
- **B3:** `Web dev for Orbit Labs: landing page $800, 3 revisions at $45.50, domain setup $19.99, 10% tax.` Expect 956.49 + 95.65 = **1052.14**.
- **B4:** `hello`. Expect a readable error in the modal, with no hang and no blank invoice.
- **B5:** `curl -X POST http://localhost:4000/api/ai/generate -H "Content-Type: application/json" -d '{"prompt":"hello"}'` with no token. Expect **401**.

### C. Mobile (Bug 2)
Use phone width (DevTools device toolbar → iPhone 12, 390×844) and tablet width (768×1024) on the dashboard, invoices, create and business pages. The menu must be hidden on load, open with ☰, and close with X, a backdrop tap, Esc, or tapping a link.

### D. Business profile (Bug 3)
"QA Design Co", qa@design.test, "45 Test Ave, Austin TX", +1 512 555 0100, tax ID `US-99-1234567`. Logo = PNG, stamp = JPG, signature = PNG (each under 1 MB). Save, then reload: all three images should show. Also try a `.pdf` and a file over 5 MB. Both should be rejected with a readable message.
