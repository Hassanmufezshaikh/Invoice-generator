# AI invoice generation

## Flow

1. **UI:** `frontend/components/Invoices.jsx` opens `AiInvoiceModal`. On submit it calls `handleGenerateFromAI(rawText)`.
2. **Generate:** `POST /api/ai/generate` with `{ prompt }` via `apiFetch` (session cookie + CSRF header), handled by `backend/routes/aiInvoiceRouter.js` (`requireAuth`, no controller). Without a session it returns 401.
3. **Prompt:** `buildInvoicePrompt` embeds an `invoiceTemplate` object (dates, `from*`, `client`, `items[]`, `taxPercent`, `notes`) and asks for JSON only. There is deliberately no `invoiceNumber`: the server generates it on save.
4. **Model fallback:** tries `MODEL_CANDIDATES` in order (`gemini-3.5-flash-lite`, `gemini-flash-lite-latest`, `gemini-3.5-flash`). `gemini-2.5-*` returns 404 for keys created after Google retired it for new users. `classifyGeminiError` sorts each failure:
   - `LEAKED_KEY` / `INVALID_KEY` → stop and return 502
   - `QUOTA_EXCEEDED` / `MODEL_NOT_FOUND` / `UNKNOWN` → try the next model
5. **Parse:** `extractTextFromResponse`, then the first `{` to the last `}`, then `JSON.parse`. On failure it returns 502 with `raw`.
6. **Response:** `{ success: true, model, data: <invoice> }`.
7. **Save:** the frontend takes `aiJson.data`, drops any `invoiceNumber`, posts the rest to `POST /api/invoices`, puts the result in navState, and routes to `/app/invoices/:id/edit`. If the save fails, `handleGenerateFromAI` throws, and `AiInvoiceModal` shows the message.

Invoice-number uniqueness is checked across **all users**, so a number the AI made up from 9,000 values would soon collide (409). That is why the server always assigns it.

## Changing the AI behaviour

- **New field for the AI to fill:** add it to `invoiceTemplate` (it is both the schema the model sees and the expected output shape). Then follow [data-model.md](data-model.md) so the invoice API stores it.
- **Prompt rules** (date format, numeric types, JSON only) are the bullet list in `buildInvoicePrompt`.
- **Models:** edit `MODEL_CANDIDATES`. The SDK is `@google/genai` (`ai.models.generateContent({ model, contents })`), and the key is `GEMINI_API_KEY`.
- The output is not schema-validated. `createInvoice` cleans it (`sanitizeItems`, `normalizeClient`), so anything the controller doesn't read is dropped.

## Checking it

```bash
# $JAR is the cookie jar from register/login (see verification.md)
curl -s -b $JAR -X POST http://localhost:4000/api/ai/generate \
  -H "X-Requested-With: XMLHttpRequest" \
  -H "Content-Type: application/json" \
  -d '{"prompt":"Invoice Acme Corp for 10 hours of consulting at $120/h, 8% tax, due in 30 days"}'
```

You need a valid `GEMINI_API_KEY`. A 502 with `errorType` points at the key, quota or model list, not the code. If every model returns `MODEL_NOT_FOUND`, Google has retired them: list the models your key can use and update `MODEL_CANDIDATES`.
