# Data model

Three Mongoose models in `backend/models/`. Every user-owned document has `owner: String` (the user's `_id` as a string) and `timestamps: true`.

## User

`name`, `email` (unique, lowercased), `passwordHash` (bcrypt, 10 rounds), `plan` (`free \| pro`, default `free`), `recoveryInvoices` (invoice `_id` strings whose recovery pack is unlocked). Only `{id, name, email, createdAt, plan, recoveryUsed}` is sent to the client (`publicUser`); `plan` there is the effective plan (`PRO_EMAILS` counts).

## Setting

One document per `key`. `key: "modules"` holds `value: {getPaid, paperwork}` (booleans) and `updatedBy` (admin email). Missing names fall back to the defaults in `backend/lib/modules.js`.

## Paperwork kit (`models/paperworkModels.js`)

All owner-scoped like invoices; numbers are unique per owner.

| Model | Fields | Notes |
|---|---|---|
| `Quote` | `quoteNumber` (`QT-…`), `issueDate`, `validUntil`, `from*`, `client` (same shape as the invoice), `items`, `currency` (default INR), `taxPercent`, `subtotal`/`tax`/`total` (server-computed), `notes`, `brandColor`, `status` (`draft sent accepted declined converted`), `invoiceNumber` | `converted` and `invoiceNumber` are set only by `/convert` |
| `RentReceipt` | `receiptNumber` (`RR-…`), `tenantName`, `landlordName`, `landlordPan`, `landlordAddress`, `propertyAddress`, `monthlyRent`, `startMonth` (`YYYY-MM`), `months` (1–12), `paymentMode` (`cash upi bank cheque`), `paymentDay` (1–28), `signatureDataUrl` (image data URL, ≤ ~300 KB), `notes` | one record = a set of monthly receipts |
| `Employee` | `name`, `employeeCode`, `designation`, `department`, `email`, `pan`, `uan`, `dateOfJoining`, `bankName`, `accountLast4`, `earnings[]`, `deductions[]` (`{label, amount}`), `active` | only the last 4 account digits are ever stored |
| `SalarySlip` | `slipNumber` (`SS-…`), `employeeId`, `employee` (snapshot of the employee's details), `month`, `paidDays`, `lopDays`, `earnings[]`, `deductions[]`, `gross`/`totalDeductions`/`netPay` (server-computed), `notes` | unique per owner + employee + month |

## Waitlist

`email` (lowercased), `feature` (`recovery_pack \| pro`), `source` (where they signed up: `panel`, `document`, `calculator`, `pricing_…`), timestamps. Unique on `{email, feature}`.

## Invoice

| Field | Type / default | Notes |
|---|---|---|
| `invoiceNumber` | String, required | used as the URL id by the frontend. Uniqueness is enforced in code, not by an index |
| `issueDate`, `dueDate` | String `YYYY-MM-DD` | not Date |
| `fromBusinessName`, `fromEmail`, `fromAddress`, `fromPhone`, `fromTaxId` | String | copied from the business profile when the invoice is created |
| `client` | `{name, email, address, phone, taxId}` | a plain string is accepted and becomes `{name}`. `taxId` is the buyer's GSTIN or PAN, upper-cased |
| `items[]` | `{id, description, qty, unitPrice}`, `_id: false` | |
| `currency` | `"USD"` | `USD`, `EUR` or `INR`, enforced by the controller (no schema enum, so old records still save). New invoices default to INR when the profile has a GSTIN or Udyam number |
| `status` | `draft \| unpaid \| paid \| overdue` | lowercased by the server. The UI shows capitalised labels |
| `taxPercent` | Number, 0 | frontend default is 18 (legacy) |
| `subtotal`, `tax`, `total` | Number | **always computed by the server** |
| `logoDataUrl`, `stampDataUrl`, `signatureDataUrl` | String URL or null | despite the name, these hold URLs, not base64 |
| `signatureName`, `signatureTitle` | String | |
| `notes` | String | shown at the foot of the paper |
| `brandColor` | String, `""` | `#RRGGBB` accent for this invoice; `""` uses the profile's brand colour (`paperData`). Anything else is dropped |
| `statusHistory[]` | `{status, at}` | written by the server only: one entry on create, one per status change. Shown as the preview's timeline |
| `reminderLog[]` | `{stage, channel, at}`, `_id: false` | written by the server only, through `POST /:id/reminders`; create and update ignore it. Last 200 kept. Feeds the reminder timeline and the filing pack's evidence log |

## BusinessProfile (one per user)

`businessName` (required), `email`, `address`, `phone`, `taxId`, `logoUrl`, `stampUrl`, `signatureUrl`, `signatureOwnerName`, `signatureOwnerTitle`, `defaultTaxPercent`, `udyamNumber` (upper-cased, `A-Z0-9-` only), `enterpriseType` (`"" \| micro \| small \| medium`), `brandColor` (`#RRGGBB` or `""`; anything else is dropped by `cleanBrandColor`). `brandColor` is not copied onto invoices: the paper reads it from the profile.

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
6. `frontend/lib/invoice.js` (`normalizeProfile`, `paperData`) and `components/paper/InvoicePaper.jsx`, if the paper should show it
7. `frontend/components/Invoices.jsx` / `Dashboard.jsx`: list rows, filters, the "You're owed" sums
8. `frontend/components/BusinessProfile.jsx`: defaults, load, save `FormData` (profile fields only)
