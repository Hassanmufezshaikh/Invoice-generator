---
name: invoice-data-change
description: Full-stack change to invoice or business-profile data in this repo. Use when adding, renaming or removing a field (e.g. discount, PO number, payment terms), changing totals/tax/currency/status logic, or any feature that spans backend model, API and UI together.
---

# Invoice / profile data change

A field lives in up to eight places, and they use **different names** for the same value. Read the mapping table and the "Where a field shows up" list in [docs/data-model.md](../../../docs/data-model.md) before editing.

1. **Plan the names.** Write down the field's name in the profile, the invoice, the multer upload field (if it is a file) and the AI template. Done when every place in the docs/data-model.md list is marked either "change" or "not affected, because …".
2. **Backend.** Update the schema, then **both** the create and the update builders in the controller (`createInvoice` / `updateInvoice` or `createBusinessProfile` / `updateBusinessProfile`). A field missing from the schema is silently dropped (this is what happened to `notes`). Totals logic belongs only in `computeTotals`; the server ignores totals sent by the client.
3. **AI template.** If the AI should fill the field, add it to `invoiceTemplate` in `backend/routes/aiInvoiceRouter.js`.
4. **Frontend.** In `CreateInvoice.jsx`, cover the initial state, the profile prefill, the load from the server, the `prepared` payload in `handleSave` and the form input. Then cover `InvoicePreview.jsx` rendering, `normalizeInvoiceFromServer` and the list in `Invoices.jsx`, `Dashboard.jsx` if KPIs change, and `BusinessProfile.jsx` for profile fields.
5. **Verify.** Run the round trip from [docs/verification.md](../../../docs/verification.md): create with the field via curl, GET it back, update it, and see it in the edit form and preview. Done when the value survives create → read → update → preview.
