import mongoose from "mongoose";
import Invoice from "../models/invoiceModel.js";
import path from "path";
import {
  cleanString,
  escapeRegex,
  queryString,
  safeImageUrl,
} from "../middleware/security.js";

const API_BASE = "http://localhost:4000";
const MAX_ITEMS = 500;

const CURRENCIES = ["USD", "EUR", "INR"];
// Unknown or missing currencies become `fallback`.
export function cleanCurrency(value, fallback = "USD") {
  const s = cleanString(value, "", 10).toUpperCase();
  return CURRENCIES.includes(s) ? s : fallback;
}

// Reminder stages of the "Get paid" sequence (see frontend/lib/reminders.js),
// plus "notice" for a sent demand notice.
const REMINDER_STAGES = ["before", "due", "friendly", "firm", "final", "legal", "notice"];
const REMINDER_CHANNELS = ["whatsapp", "email", "copy", "print"];
const MAX_REMINDERS = 200;

// "#RRGGBB" or "" (use the profile's brand colour).
export function cleanBrandColor(value) {
  const s = typeof value === "string" ? value.trim() : "";
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s.toUpperCase() : "";
}

// Tax is a percentage: keep it a finite number between 0 and 100.
export function cleanTaxPercent(value, fallback = 0) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(Math.max(n, 0), 100);
}

// For updates: a field the client left out keeps its stored value.
function keepOr(value, existing, maxLength = 2000) {
  return value === undefined ? existing : cleanString(value, existing ?? "", maxLength);
}

// For updates of image fields: invalid values clear the image.
function imageOr(value, existing) {
  return value === undefined ? existing : safeImageUrl(value);
}

function firstDefined(...values) {
  return values.find((v) => v !== undefined);
}

export function computeTotals(items = [], taxPercent = 0) {
  const safe = Array.isArray(items) ? items.filter(Boolean) : [];
  const subtotal = safe.reduce(
    (sum, item) =>
      sum + Number(item.qty || 0) * Number(item.unitPrice || 0),
    0
  );
  const tax = (subtotal * Number(taxPercent || 0)) / 100;
  const total = subtotal + tax;
  return { subtotal, tax, total };
}

function parseItemField(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val;

  if (typeof val === "string") {
    try {
      return JSON.parse(val);
    } catch {
      return [];
    }
  }

  return [];
}

export function isObjectIdString(val) {
  return typeof val === "string" && /^[0-9a-fA-F]{24}$/.test(val);
}

function uploadedFilesToUrls(req) {
  const urls = {};
  if (!req.files) return urls;

  const mapping = {
    logoName: "logoDataUrl",
    stampName: "stampDataUrl",
    signatureNameMeta: "signatureDataUrl",
    logo: "logoDataUrl",
    stamp: "stampDataUrl",
    signature: "signatureDataUrl",
  };

  Object.keys(mapping).forEach((field) => {
    const arr = req.files[field];
    if (Array.isArray(arr) && arr[0]) {
      const filename =
        arr[0].filename || (arr[0].path && path.basename(arr[0].path));
      if (filename) {
        urls[mapping[field]] = `${API_BASE}/uploads/${filename}`;
      }
    }
  });

  return urls;
}

export function sanitizeItems(rawItems) {
  const items = Array.isArray(rawItems) ? rawItems.slice(0, MAX_ITEMS) : [];

  return items
    .map((item, index) => ({
      id: cleanString(item?.id, "", 64) || String(index + 1),
      description: cleanString(item?.description, "", 1000),
      qty: Number(item?.qty ?? 1),
      unitPrice: Number(item?.unitPrice ?? 0),
    }))
    .filter((item) => item.description.length > 0)
    .map((item) => ({
      ...item,
      qty: Number.isFinite(item.qty) && item.qty > 0 && item.qty <= 1e9 ? item.qty : 1,
      unitPrice:
        Number.isFinite(item.unitPrice) && item.unitPrice >= 0 && item.unitPrice <= 1e12
          ? item.unitPrice
          : 0,
    }));
}

export function normalizeClient(clientValue) {
  if (typeof clientValue === "string" && clientValue.trim()) {
    return {
      name: cleanString(clientValue, "", 200),
      email: "",
      address: "",
      phone: "",
      taxId: "",
    };
  }

  if (clientValue && typeof clientValue === "object") {
    return {
      name: cleanString(clientValue.name, "", 200),
      email: cleanString(clientValue.email, "", 254),
      address: cleanString(clientValue.address, "", 1000),
      phone: cleanString(clientValue.phone, "", 50),
      // GSTIN or PAN, used on demand notices and the Samadhaan pack.
      taxId: cleanString(clientValue.taxId, "", 64).toUpperCase(),
    };
  }

  return {
    name: "",
    email: "",
    address: "",
    phone: "",
    taxId: "",
  };
}

export async function generateUniqueInvoiceNumber(attempts = 8) {
  for (let i = 0; i < attempts; i++) {
    const ts = Date.now().toString();
    const suffix = Math.floor(Math.random() * 900000)
      .toString()
      .padStart(6, "0");
    const candidate = `INV-${ts.slice(-6)}-${suffix}`;

    const exists = await Invoice.exists({ invoiceNumber: candidate });
    if (!exists) return candidate;

    await new Promise((resolve) => setTimeout(resolve, 2));
  }

  return new mongoose.Types.ObjectId().toString();
}

// CREATE
export async function createInvoice(req, res) {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const body = req.body || {};

    const parsedItems = Array.isArray(body.items)
      ? body.items
      : parseItemField(body.items);

    const items = sanitizeItems(parsedItems);

    if (!items.length) {
      return res.status(400).json({
        success: false,
        message: "At least one invoice item with a description is required.",
      });
    }

    const taxPercent = cleanTaxPercent(
      body.taxPercent ?? body.tax ?? body.defaultTaxPercent ?? 0
    );

    const totals = computeTotals(items, taxPercent);
    const fileUrls = uploadedFilesToUrls(req);

    const invoiceNumberProvided = cleanString(body.invoiceNumber, "", 64) || null;

    if (invoiceNumberProvided) {
      const duplicate = await Invoice.exists({
        invoiceNumber: invoiceNumberProvided,
      });

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "Invoice number already exists",
        });
      }
    }

    const invoiceNumber =
      invoiceNumberProvided || (await generateUniqueInvoiceNumber());

    const doc = new Invoice({
      _id: new mongoose.Types.ObjectId(),
      owner: userId,
      invoiceNumber,
      issueDate:
        cleanString(body.issueDate, "", 32) || new Date().toISOString().slice(0, 10),
      dueDate: cleanString(body.dueDate, "", 32),
      fromBusinessName: cleanString(body.fromBusinessName, "", 200),
      fromEmail: cleanString(body.fromEmail, "", 254),
      fromAddress: cleanString(body.fromAddress, "", 1000),
      fromPhone: cleanString(body.fromPhone, "", 50),
      fromTaxId: cleanString(body.fromTaxId || body.fromGst, "", 64), // Support legacy GST field
      client: normalizeClient(body.client),
      items,
      subtotal: totals.subtotal,
      tax: totals.tax,
      total: totals.total,
      currency: cleanCurrency(body.currency),
      status: cleanString(body.status, "", 20).toLowerCase() || "draft",
      taxPercent,
      logoDataUrl:
        fileUrls.logoDataUrl || safeImageUrl(body.logoDataUrl || body.logo) || null,
      stampDataUrl:
        fileUrls.stampDataUrl || safeImageUrl(body.stampDataUrl || body.stamp) || null,
      signatureDataUrl:
        fileUrls.signatureDataUrl ||
        safeImageUrl(body.signatureDataUrl || body.signature) ||
        null,
      signatureName: cleanString(body.signatureName, "", 200),
      signatureTitle: cleanString(body.signatureTitle, "", 200),
      notes: cleanString(body.notes || body.aiSource, "", 5000),
      brandColor: cleanBrandColor(body.brandColor),
    });
    // The server owns the history; anything the client sent is ignored.
    doc.statusHistory = [{ status: doc.status, at: new Date() }];
    doc.reminderLog = [];

    let saved = null;
    let attempts = 0;

    while (attempts < 6) {
      try {
        saved = await doc.save();
        break;
      } catch (err) {
        if (
          err &&
          err.code === 11000 &&
          err.keyPattern &&
          err.keyPattern.invoiceNumber
        ) {
          attempts++;
          doc.invoiceNumber = await generateUniqueInvoiceNumber();
          continue;
        }
        throw err;
      }
    }

    if (!saved) {
      return res.status(500).json({
        success: false,
        message: "Failed to create invoice",
      });
    }

    return res.status(201).json({
      success: true,
      message: "Invoice created",
      data: saved,
    });
  } catch (err) {
    console.error("createInvoice error:", err);
    if (err?.name === "ValidationError") {
      return res.status(400).json({ success: false, message: "Invalid invoice data" });
    }
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
}

// GET ALL
export async function getInvoices(req, res) {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const q = { owner: userId };

    // Only plain strings reach the query: no objects ({"$ne": ...}) or arrays.
    const status = queryString(req.query.status, 20);
    const invoiceNumber = queryString(req.query.invoiceNumber, 64);
    const searchText = queryString(req.query.search, 100);

    if (status) q.status = status;
    if (invoiceNumber) q.invoiceNumber = invoiceNumber;

    if (searchText) {
      // Escaped, so the user's text is matched literally (no regex injection / ReDoS).
      const search = escapeRegex(searchText);
      q.$or = [
        { fromEmail: { $regex: search, $options: "i" } },
        { "client.email": { $regex: search, $options: "i" } },
        { "client.name": { $regex: search, $options: "i" } },
        { invoiceNumber: { $regex: search, $options: "i" } },
      ];
    }

    const invoices = await Invoice.find(q).sort({ createdAt: -1 }).lean();

    return res.status(200).json({
      success: true,
      data: invoices,
    });
  } catch (err) {
    console.error("GETINVOICE ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
}

// GET BY ID
export async function getInvoiceById(req, res) {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const { id } = req.params;

    // Scoped to the owner: another user's invoice looks exactly like a missing
    // one (404), so invoice ids/numbers can't be probed.
    const inv = await Invoice.findOne(
      isObjectIdString(id)
        ? { _id: id, owner: String(userId) }
        : { invoiceNumber: String(id), owner: String(userId) }
    );

    if (!inv) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: inv,
    });
  } catch (err) {
    console.error("GETINVOICEBYID ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
}

// UPDATE
export async function updateInvoice(req, res) {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const { id } = req.params;
    const body = req.body || {};

    const query = isObjectIdString(id)
      ? { _id: id, owner: userId }
      : { invoiceNumber: String(id), owner: userId };

    const existing = await Invoice.findOne(query);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found",
      });
    }

    const newInvoiceNumber = cleanString(body.invoiceNumber, "", 64);

    if (newInvoiceNumber && newInvoiceNumber !== existing.invoiceNumber) {
      const conflict = await Invoice.findOne({
        invoiceNumber: newInvoiceNumber,
      });

      if (conflict && String(conflict._id) !== String(existing._id)) {
        return res.status(409).json({
          success: false,
          message: "Invoice number already exists",
        });
      }
    }

    const parsedItems =
      body.items !== undefined
        ? Array.isArray(body.items)
          ? body.items
          : parseItemField(body.items)
        : existing.items;

    const items = sanitizeItems(parsedItems);

    if (!items.length) {
      return res.status(400).json({
        success: false,
        message: "At least one invoice item with a description is required.",
      });
    }

    const taxPercent = cleanTaxPercent(
      body.taxPercent ??
        body.tax ??
        body.defaultTaxPercent ??
        existing.taxPercent ??
        0,
      existing.taxPercent ?? 0
    );

    const totals = computeTotals(items, taxPercent);
    const fileUrls = uploadedFilesToUrls(req);

    const update = {
      brandColor: body.brandColor === undefined ? existing.brandColor || "" : cleanBrandColor(body.brandColor),
      invoiceNumber: newInvoiceNumber || existing.invoiceNumber,
      issueDate: keepOr(body.issueDate, existing.issueDate, 32),
      dueDate: keepOr(body.dueDate, existing.dueDate, 32),
      fromBusinessName: keepOr(body.fromBusinessName, existing.fromBusinessName, 200),
      fromEmail: keepOr(body.fromEmail, existing.fromEmail, 254),
      fromAddress: keepOr(body.fromAddress, existing.fromAddress, 1000),
      fromPhone: keepOr(body.fromPhone, existing.fromPhone, 50),
      fromTaxId: keepOr(
        firstDefined(body.fromTaxId, body.fromGst),
        existing.fromTaxId ?? existing.fromGst,
        64
      ),
      client:
        body.client !== undefined
          ? normalizeClient(body.client)
          : existing.client,
      items,
      subtotal: totals.subtotal,
      tax: totals.tax,
      total: totals.total,
      currency:
        body.currency === undefined
          ? existing.currency
          : cleanCurrency(body.currency, existing.currency || "USD"),
      status: cleanString(body.status, "", 20).toLowerCase() || existing.status,
      taxPercent,
      logoDataUrl:
        fileUrls.logoDataUrl ??
        imageOr(firstDefined(body.logoDataUrl, body.logo), existing.logoDataUrl),
      stampDataUrl:
        fileUrls.stampDataUrl ??
        imageOr(firstDefined(body.stampDataUrl, body.stamp), existing.stampDataUrl),
      signatureDataUrl:
        fileUrls.signatureDataUrl ??
        imageOr(
          firstDefined(body.signatureDataUrl, body.signature),
          existing.signatureDataUrl
        ),
      signatureName: keepOr(body.signatureName, existing.signatureName, 200),
      signatureTitle: keepOr(body.signatureTitle, existing.signatureTitle, 200),
      notes: keepOr(firstDefined(body.notes, body.aiSource), existing.notes, 5000),
    };

    // Push a history entry only if the stored status really changes. The
    // `$ne` filter makes that check and the write one atomic step, so two
    // requests at once can't both record the same change.
    const opts = { new: true, runValidators: true };
    let updated = await Invoice.findOneAndUpdate(
      { _id: existing._id, status: { $ne: update.status } },
      { $set: update, $push: { statusHistory: { status: update.status, at: new Date() } } },
      opts
    );
    if (!updated) {
      updated = await Invoice.findByIdAndUpdate(existing._id, { $set: update }, opts);
    }

    return res.status(200).json({
      success: true,
      message: "Invoice updated",
      data: updated,
    });
  } catch (err) {
    console.error("updateInvoice error:", err);
    if (err?.name === "ValidationError") {
      return res.status(400).json({ success: false, message: "Invalid invoice data" });
    }
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
}

// POST /api/invoices/:id/reminders  { stage, channel }
// Records that the user sent a reminder. The log is written only here, so a
// client can't rewrite it through create/update.
export async function logReminder(req, res) {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ success: false, message: "Authentication required." });
    }

    const body = req.body || {};
    const stage = cleanString(body.stage, "", 20).toLowerCase();
    const channel = cleanString(body.channel, "", 20).toLowerCase();
    if (!REMINDER_STAGES.includes(stage) || !REMINDER_CHANNELS.includes(channel)) {
      return res.status(400).json({ success: false, message: "Unknown reminder stage or channel." });
    }

    const { id } = req.params;
    const query = isObjectIdString(id)
      ? { _id: id, owner: String(userId) }
      : { invoiceNumber: String(id), owner: String(userId) };

    const updated = await Invoice.findOneAndUpdate(
      query,
      {
        $push: {
          reminderLog: { $each: [{ stage, channel, at: new Date() }], $slice: -MAX_REMINDERS },
        },
      },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: "Invoice not found" });
    }

    return res.status(200).json({ success: true, data: updated });
  } catch (err) {
    console.error("logReminder error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
}

// GET /api/invoices/clients
// The caller's past clients (latest details per client name), for autocomplete.
export async function getClients(req, res) {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ success: false, message: "Authentication required." });
    }

    const clients = await Invoice.aggregate([
      { $match: { owner: String(userId), "client.name": { $type: "string", $ne: "" } } },
      { $sort: { updatedAt: -1 } },
      {
        $group: {
          _id: { $toLower: "$client.name" },
          name: { $first: "$client.name" },
          email: { $first: "$client.email" },
          address: { $first: "$client.address" },
          phone: { $first: "$client.phone" },
          taxId: { $first: "$client.taxId" },
          invoiceCount: { $sum: 1 },
          lastInvoicedAt: { $first: "$updatedAt" },
        },
      },
      { $sort: { lastInvoicedAt: -1 } },
      { $limit: 200 },
      { $project: { _id: 0, name: 1, email: 1, address: 1, phone: 1, taxId: 1, invoiceCount: 1, lastInvoicedAt: 1 } },
    ]);

    return res.status(200).json({ success: true, data: clients });
  } catch (err) {
    console.error("getClients error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
}

// DELETE
export async function deleteInvoice(req, res) {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const { id } = req.params;

    const query = isObjectIdString(id)
      ? { _id: id, owner: userId }
      : { invoiceNumber: String(id), owner: userId };

    const found = await Invoice.findOne(query);

    if (!found) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found",
      });
    }

    await Invoice.deleteOne({ _id: found._id });

    return res.status(200).json({
      success: true,
      message: "Invoice deleted",
    });
  } catch (err) {
    console.error("DELETEINVOICE ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
}