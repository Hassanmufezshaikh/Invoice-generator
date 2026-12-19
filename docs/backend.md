# Backend

Express 5, ESM (`"type": "module"`, so imports need the `.js` extension), Mongoose 9. Start it from inside `backend/`, because `uploads/` is resolved from `process.cwd()`.

## Layout

| Folder | Role |
|---|---|
| `server.js` | middleware (CORS, JSON 20 MB limit), route mounting, `/uploads` static, `connectDB()` |
| `config/db.js` | Mongoose connect. **Calls `process.exit(1)` on failure** |
| `middleware/requireAuth.js` | JWT check (HS256 only) from the `token` cookie, or an `Authorization: Bearer` header → `req.userId`, `req.userEmail`. Exits at startup if `JWT_SECRET` is unset |
| `middleware/security.js` | rate limiters and input helpers: `cleanString`, `queryString`, `escapeRegex`, `safeImageUrl`. See [security.md](security.md) |
| `routes/` | one router per resource. Auth is applied with `router.use(requireAuth)` |
| `controllers/` | handlers. Each one checks `req.userId` again and wraps everything in try/catch |
| `models/` | `User`, `Invoice`, `BusinessProfile`, `Waitlist`, `Setting`, and the paperwork models (`Quote`, `RentReceipt`, `Employee`, `SalarySlip` in `paperworkModels.js`); see [data-model.md](data-model.md) |
| `lib/modules.js` | `MODULES` (`getPaid` on, `paperwork` off by default), `getModules()` (5 s cache), `setModules()`, and `requireModule(name)`, which answers 404 while a module is off |
| `lib/admin.js`, `middleware/requireAdmin.js` | admins are the accounts in `ADMIN_EMAILS`; `requireAdmin` (after `requireAuth`) reads the email from the database and answers 404 to everyone else |
| `lib/plan.js` | `effectivePlan(user)` (`pro` from the stored plan or the `PRO_EMAILS` env list), `FREE_RECOVERY_PACKS` (1), `FREE_EMPLOYEES` (2) |
| `uploads/` | multer output (git-ignored). It must already exist; multer won't create it |

The AI route keeps its logic inside `routes/aiInvoiceRouter.js` instead of a controller. See [ai-generation.md](ai-generation.md).

## Endpoints

| Method & path | Auth | Notes |
|---|---|---|
| `POST /api/auth/register` | – | `{name, email, password≥8}` → 201 `{user}` + httpOnly `token` cookie. 409 if the email exists |
| `POST /api/auth/login` | – | `{email, password}` → `{user}` + httpOnly `token` cookie |
| `POST /api/auth/logout` | – | clears the `token` cookie → `{success}` |
| `GET /api/auth/me` | ✔ | `{user}`, including `plan`, `recoveryUsed` and `isAdmin` |
| `GET /api/invoices` | ✔ | query `status`, `invoiceNumber`, `search` (regex over client name/email, fromEmail, invoiceNumber). Newest first |
| `GET /api/invoices/clients` | ✔ | the caller's past clients `{name, email, address, phone, invoiceCount, lastInvoicedAt}`, most recent first, max 200. Registered before `/:id` |
| `GET /api/invoices/:id` | ✔ | `:id` = ObjectId **or** invoiceNumber. 404 if missing **or** not the owner |
| `POST /api/invoices` | ✔ | JSON. Needs at least one item with a description. 409 on a duplicate `invoiceNumber`. Generates `INV-<6 ts>-<6 rand>` if none is given |
| `PUT /api/invoices/:id` | ✔ | partial update. Fields left out keep their stored values. A status change appends to `statusHistory`; a client-sent `statusHistory` is ignored |
| `DELETE /api/invoices/:id` | ✔ | |
| `POST /api/invoices/:id/reminders` | ✔ + `getPaid` on | `{stage, channel}` → appends to `reminderLog` (last 200 kept). `stage` ∈ `before due friendly firm final legal notice`, `channel` ∈ `whatsapp email copy print`, else 400. 404 if not the owner |
| `GET /api/recovery/status?invoiceId=` | ✔ + `getPaid` on | `{plan, unlocked, freeLeft, recoveryUsed}` for one of the caller's invoices (id or number). Doesn't spend anything. `freeLeft` is `null` on Pro |
| `POST /api/recovery/start` | ✔ + `getPaid` on | `{invoiceId}` → unlocks the recovery pack (MSMED interest, final notice, demand notice, filing pack) for that invoice. Idempotent. A free account gets one; after that **402** `{needsUpgrade: true}` |
| `GET /api/modules` | – | public: `{modules: {getPaid, paperwork}}`. The frontend hides pages and links from it |
| `GET /api/admin/modules` | admin | `{modules, labels, updatedAt, updatedBy}`. 404 for non-admins |
| `PUT /api/admin/modules` | admin | `{getPaid?: bool, paperwork?: bool}`; anything else 400. Logged with the admin's email |
| `GET/POST /api/paperwork/{quotes,rent-receipts,employees,salary-slips}` | ✔ + `paperwork` on | list (newest first, max 500) / create. `salary-slips` list takes `?month=YYYY-MM&employeeId=` |
| `GET/PUT/DELETE /api/paperwork/<kind>/:id` | ✔ + `paperwork` on | `:id` = ObjectId or the document number (`QT-…`, `RR-…`, `SS-…`; employees by id only). PUT is a partial update. Other users' records 404 |
| `POST /api/paperwork/quotes/:id/convert` | ✔ + `paperwork` on | makes a draft invoice from the quote (once; again returns the same `invoiceNumber`), images from the profile |
| `POST /api/paperwork/salary-slips/batch` | ✔ + `paperwork` on | `{month}` → one slip per active employee without one that month. Pro only (402 `needsUpgrade` on Free) |
| `POST /api/paperwork/employees` | | 402 `needsUpgrade` past `FREE_EMPLOYEES` on Free |
| `POST /api/waitlist` | – | public. `{email, feature: recovery_pack\|pro, source}` → 200 (also for a repeat). 400 on a bad email or feature. 5 per hour per IP |
| `GET /api/businessProfile/me` | ✔ | **204 with an empty body** when there is no profile. Callers must handle that |
| `POST /api/businessProfile` | ✔ | multipart: files `logo`, `stamp`, `signature` (what the frontend sends) or the legacy `logoName`, `stampName`, `signatureNameMeta`, plus text fields. Images only (PNG/JPG/WEBP/GIF), 5 MB each. Upload errors return 400 JSON |
| `PUT /api/businessProfile/:id` | ✔ | same as POST. `:id` is the profile's `_id` |
| `POST /api/ai/generate` | ✔ | `{prompt}` → `{success, model, data: <invoice JSON>}`. Requires login because it spends Gemini credits |

## Measuring demand for paid plans

There is no checkout yet. Before adding Razorpay, check whether people want to pay (aim: 20+ waitlist sign-ups):

```js
// mongosh, against MONGODB_URI
db.waitlists.aggregate([{ $group: { _id: { feature: "$feature", source: "$source" }, n: { $sum: 1 } } }])
db.users.countDocuments({ "recoveryInvoices.0": { $exists: true } })   // used the free recovery pack
db.invoices.countDocuments({ "reminderLog.0": { $exists: true } })     // sent at least one reminder
```

## Controller conventions

Follow the pattern in `controllers/invoiceController.js`:

- Check `req.userId` (return 401 if missing), then scope every query by `owner: userId`.
- Coerce and clean the body yourself with the helpers in `middleware/security.js` (`cleanString` for text, `safeImageUrl` for image fields, `queryString` + `escapeRegex` for query params). Never pass a raw body or query value into a Mongo filter. Helpers such as `sanitizeItems`, `normalizeClient`, `computeTotals` and `parseItemField` live in the invoice controller; reuse them rather than writing new ones.
- On update, use `body.x ?? existing.x`, then `findByIdAndUpdate(id, { $set: update }, { new: true, runValidators: true })`.
- On error, log with `console.error("<fn> error:", err)` and return 500 `{ success: false, message: "Server error" }`. Never put `err.message` in a response.
- File uploads become absolute URLs (`http://localhost:4000/uploads/<file>`, the `API_BASE` constant at the top of each controller), stored as plain strings.
- The server listens on `PORT` (default 4000).

## Known issues

- `invoiceNumber` is indexed but not `unique`. Uniqueness is only checked in code, and the duplicate-key retry loop in `createInvoice` never fires.
- `businessProfileModel` defaults `logoUrl` / `stampUrl` to the **string** `"null"`.
