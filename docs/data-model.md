# Data model

Three Mongoose models in `backend/models/`. Every user-owned document has `owner: String` (the user's `_id` as a string) and `timestamps: true`.

## User

`name`, `email` (unique, lowercased), `passwordHash` (bcrypt, 10 rounds). Only `{id, name, email, createdAt}` is sent to the client (`publicUser`).

## Invoice

| Field | Type / default | Notes |
|---|---|---|
| `invoiceNumber` | String, required | used as the URL id by the frontend. Uniqueness is enforced in code, not by an index |
| `issueDate`, `dueDate` | String `YYYY-MM-DD` | not Date |
| `fromBusinessName`, `fromEmail`, `fromAddress`, `fromPhone`, `fromTaxId` | String | copied from the business profile when the invoice is created |
| `client` | `{name, email, address, phone}` | a plain string is accepted and becomes `{name}` |
| `items[]` | `{id, description, qty, unitPrice}`, `_id: false` | |
| `currency` | `"USD"` | USD / EUR in the UI |
| `status` | `draft \| unpaid \| paid \| overdue` | lowercased by the server. The UI shows capitalised labels |
| `taxPercent` | Number, 0 | frontend default is 18 (legacy) |
| `subtotal`, `tax`, `total` | Number | **always computed by the server** |
| `logoDataUrl`, `stampDataUrl`, `signatureDataUrl` | String URL or null | despite the name, these hold URLs, not base64 |
| `signatureName`, `signatureTitle` | String | |
| ~~`notes`~~ | — | sent and set by the controller but **not in the schema**, so it is dropped |

## BusinessProfile (one per user)

`businessName` (required), `email`, `address`, `phone`, `taxId`, `logoUrl`, `stampUrl`, `signatureUrl`, `signatureOwnerName`, `signatureOwnerTitle`, `defaultTaxPercent`.

## Profile → invoice field mapping

`CreateInvoice` copies profile values into a new invoice. The names differ:

| BusinessProfile | Invoice |
|---|---|
| `businessName` | `fromBusinessName` |
| `email` / `address` / `phone` | `fromEmail` / `fromAddress` / `fromPhone` |
| `taxId` (legacy `gst`) | `fromTaxId` (legacy `fromGst`) |
| `logoUrl` / `stampUrl` / `signatureUrl` | `logoDataUrl` / `stampDataUrl` / `signatureDataUrl` |
| `signatureOwnerName` / `signatureOwnerTitle` | `signatureName` / `signatureTitle` |
| `defaultTaxPercent` | `taxPercent` |

Multer upload field names differ again: `logoName`, `stampName`, `signatureNameMeta`.

## Where a field shows up

A field on an invoice or profile appears in up to eight places. [`.claude/skills/invoice-data-change`](../.claude/skills/invoice-data-change/SKILL.md) walks through all of them:

1. `backend/models/*Model.js` schema
2. `backend/controllers/*Controller.js` create **and** update builders
3. `backend/routes/aiInvoiceRouter.js` `invoiceTemplate` (if the AI should fill it)
4. `frontend/components/CreateInvoice.jsx`: initial state, profile prefill, server load, `handleSave` `prepared` payload, form input
5. `frontend/components/InvoicePreview.jsx`: render
6. `frontend/components/Invoices.jsx`: `normalizeInvoiceFromServer`, list columns and filters
7. `frontend/components/Dashboard.jsx`: if it affects KPIs
8. `frontend/components/BusinessProfile.jsx`: defaults, load, save `FormData` (profile fields only)
