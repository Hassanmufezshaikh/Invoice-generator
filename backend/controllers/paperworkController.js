import mongoose from "mongoose";
import Invoice from "../models/invoiceModel.js";
import BusinessProfile from "../models/businessProfileModel.js";
import User from "../models/userModel.js";
import { Employee, Quote, RentReceipt, SalarySlip } from "../models/paperworkModels.js";
import { cleanString, queryString, safeImageUrl } from "../middleware/security.js";
import { FREE_EMPLOYEES, effectivePlan } from "../lib/plan.js";
import {
  cleanBrandColor,
  cleanCurrency,
  cleanTaxPercent,
  computeTotals,
  generateUniqueInvoiceNumber,
  isObjectIdString,
  normalizeClient,
  sanitizeItems,
} from "./invoiceController.js";

// ---------- value cleaners ----------

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_LIST = 500;
// A signature image is small; refuse anything bigger than about 300 KB.
const MAX_SIGNATURE_CHARS = 400_000;

function cleanDate(v) {
  const s = cleanString(v, "", 10);
  return DATE.test(s) ? s : "";
}
function cleanMonth(v) {
  const s = cleanString(v, "", 7);
  return MONTH.test(s) ? s : "";
}
function cleanMoney(v, max = 1e10) {
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0 || n > max) return 0;
  return Math.round(n * 100) / 100;
}
function cleanInt(v, min, max, fallback) {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= min && n <= max ? n : fallback;
}
function cleanAmounts(list) {
  return (Array.isArray(list) ? list.slice(0, 20) : [])
    .map((x) => ({ label: cleanString(x?.label, "", 100), amount: cleanMoney(x?.amount) }))
    .filter((x) => x.label);
}
const sum = (list) => Math.round(list.reduce((n, x) => n + x.amount, 0) * 100) / 100;
const upperId = (v, max) => cleanString(v, "", max).toUpperCase().replace(/[^A-Z0-9]/g, "");
const fail = (message) => ({ error: message });

function newNumber(prefix) {
  const ts = Date.now().toString().slice(-6);
  const rand = Math.floor(Math.random() * 10000).toString().padStart(4, "0");
  return `${prefix}-${ts}-${rand}`;
}

// ---------- per-document cleaning ----------
// Each takes the merged input ({...stored, ...body}) and returns { data } or
// { error }. Server-computed fields (totals, numbers, status "converted") are
// never taken from the client.

const QUOTE_STATUSES = ["draft", "sent", "accepted", "declined"];

async function cleanQuote(input, existing) {
  const items = sanitizeItems(input.items);
  if (!items.length) return fail("Add at least one item with a description.");
  const taxPercent = cleanTaxPercent(input.taxPercent);
  const totals = computeTotals(items, taxPercent);
  const status = existing?.status === "converted"
    ? "converted"
    : QUOTE_STATUSES.includes(input.status) ? input.status : "draft";
  return {
    data: {
      issueDate: cleanDate(input.issueDate) || new Date().toISOString().slice(0, 10),
      validUntil: cleanDate(input.validUntil),
      fromBusinessName: cleanString(input.fromBusinessName, "", 200),
      fromEmail: cleanString(input.fromEmail, "", 254),
      fromAddress: cleanString(input.fromAddress, "", 1000),
      fromPhone: cleanString(input.fromPhone, "", 50),
      fromTaxId: cleanString(input.fromTaxId, "", 64),
      client: normalizeClient(input.client),
      items,
      currency: cleanCurrency(input.currency, "INR"),
      taxPercent,
      ...totals,
      notes: cleanString(input.notes, "", 5000),
      brandColor: cleanBrandColor(input.brandColor),
      status,
    },
  };
}

async function cleanRentReceipt(input) {
  const data = {
    tenantName: cleanString(input.tenantName, "", 200),
    landlordName: cleanString(input.landlordName, "", 200),
    landlordPan: upperId(input.landlordPan, 10),
    landlordAddress: cleanString(input.landlordAddress, "", 1000),
    propertyAddress: cleanString(input.propertyAddress, "", 1000),
    monthlyRent: cleanMoney(input.monthlyRent),
    startMonth: cleanMonth(input.startMonth),
    months: Math.min(Math.max(cleanInt(input.months, 1, 1000, 1), 1), 12),
    paymentMode: ["cash", "upi", "bank", "cheque"].includes(input.paymentMode) ? input.paymentMode : "upi",
    paymentDay: cleanInt(input.paymentDay, 1, 28, 1),
    notes: cleanString(input.notes, "", 2000),
  };
  if (!data.tenantName || !data.landlordName || !data.propertyAddress) {
    return fail("Tenant, landlord and property address are required.");
  }
  if (!data.monthlyRent) return fail("Enter the monthly rent.");
  if (!data.startMonth) return fail("Pick the first month (YYYY-MM).");
  if (input.signatureDataUrl !== undefined) {
    const sig = typeof input.signatureDataUrl === "string" && input.signatureDataUrl.length <= MAX_SIGNATURE_CHARS
      ? safeImageUrl(input.signatureDataUrl)
      : null;
    data.signatureDataUrl = sig || null;
  }
  return { data };
}

function cleanEmployeeFields(input) {
  return {
    name: cleanString(input.name, "", 200),
    employeeCode: cleanString(input.employeeCode, "", 40),
    designation: cleanString(input.designation, "", 120),
    department: cleanString(input.department, "", 120),
    email: cleanString(input.email, "", 254),
    pan: upperId(input.pan, 10),
    uan: cleanString(input.uan, "", 20).replace(/\D/g, "").slice(0, 12),
    dateOfJoining: cleanDate(input.dateOfJoining),
    bankName: cleanString(input.bankName, "", 120),
    // Whatever was typed, keep only the last 4 digits.
    accountLast4: cleanString(input.accountLast4, "", 40).replace(/\D/g, "").slice(-4),
  };
}

async function cleanEmployee(input) {
  const data = {
    ...cleanEmployeeFields(input),
    earnings: cleanAmounts(input.earnings),
    deductions: cleanAmounts(input.deductions),
    active: input.active !== false,
  };
  if (!data.name) return fail("Enter the employee's name.");
  return { data };
}

function daysInMonth(month) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

function slipFigures(earnings, deductions) {
  const gross = sum(earnings);
  const totalDeductions = sum(deductions);
  return { gross, totalDeductions, netPay: Math.round((gross - totalDeductions) * 100) / 100 };
}

async function cleanSalarySlip(input, existing, req) {
  const month = cleanMonth(input.month);
  if (!month) return fail("Pick the month (YYYY-MM).");
  const employeeId = cleanString(input.employeeId, "", 24);
  if (!isObjectIdString(employeeId)) return fail("Pick an employee.");

  let snapshot = existing?.employee;
  if (!existing || existing.employeeId !== employeeId) {
    const emp = await Employee.findOne({ _id: employeeId, owner: String(req.userId) }).lean();
    if (!emp) return fail("Pick an employee.");
    snapshot = cleanEmployeeFields(emp);
    delete snapshot.email;
  }
  const earnings = cleanAmounts(input.earnings);
  const deductions = cleanAmounts(input.deductions);
  const max = daysInMonth(month);
  return {
    data: {
      employeeId,
      employee: snapshot,
      month,
      paidDays: cleanInt(input.paidDays, 0, max, max),
      lopDays: cleanInt(input.lopDays, 0, max, 0),
      earnings,
      deductions,
      ...slipFigures(earnings, deductions),
      notes: cleanString(input.notes, "", 2000),
    },
  };
}

// ---------- generic owner-scoped CRUD ----------

function lookup(numberField, owner, id) {
  if (typeof id !== "string" || !id) return null;
  return isObjectIdString(id) ? { _id: id, owner } : { [numberField]: id, owner };
}

function crud({ Model, numberField, prefix, clean, listFilter = () => ({}), beforeCreate }) {
  const auth = (req, res) => {
    if (!req.userId) {
      res.status(401).json({ success: false, message: "Authentication required" });
      return null;
    }
    return String(req.userId);
  };

  return {
    async list(req, res) {
      try {
        const owner = auth(req, res);
        if (!owner) return;
        const docs = await Model.find({ owner, ...listFilter(req) }).sort({ createdAt: -1 }).limit(MAX_LIST).lean();
        return res.status(200).json({ success: true, data: docs });
      } catch (err) {
        console.error(`${Model.modelName} list error:`, err);
        return res.status(500).json({ success: false, message: "Server error" });
      }
    },

    async get(req, res) {
      try {
        const owner = auth(req, res);
        if (!owner) return;
        const q = lookup(numberField, owner, req.params.id);
        const doc = q && (await Model.findOne(q).lean());
        if (!doc) return res.status(404).json({ success: false, message: "Not found" });
        return res.status(200).json({ success: true, data: doc });
      } catch (err) {
        console.error(`${Model.modelName} get error:`, err);
        return res.status(500).json({ success: false, message: "Server error" });
      }
    },

    async create(req, res) {
      try {
        const owner = auth(req, res);
        if (!owner) return;
        if (beforeCreate) {
          const stop = await beforeCreate(req);
          if (stop) return res.status(stop.status).json(stop.body);
        }
        const r = await clean(req.body || {}, null, req);
        if (r.error) return res.status(400).json({ success: false, message: r.error });
        for (let attempt = 0; attempt < 5; attempt++) {
          try {
            const number = prefix ? { [numberField]: newNumber(prefix) } : {};
            const doc = await Model.create({ ...r.data, owner, ...number });
            return res.status(201).json({ success: true, data: doc });
          } catch (err) {
            if (prefix && err?.code === 11000 && err.keyPattern?.[numberField]) continue;
            throw err;
          }
        }
        return res.status(500).json({ success: false, message: "Server error" });
      } catch (err) {
        if (err?.code === 11000) {
          return res.status(409).json({ success: false, message: "That already exists." });
        }
        if (err?.name === "ValidationError") return res.status(400).json({ success: false, message: "Invalid data" });
        console.error(`${Model.modelName} create error:`, err);
        return res.status(500).json({ success: false, message: "Server error" });
      }
    },

    async update(req, res) {
      try {
        const owner = auth(req, res);
        if (!owner) return;
        const q = lookup(numberField, owner, req.params.id);
        const doc = q && (await Model.findOne(q));
        if (!doc) return res.status(404).json({ success: false, message: "Not found" });
        // Fields left out keep their stored values.
        const r = await clean({ ...doc.toObject(), ...(req.body || {}) }, doc.toObject(), req);
        if (r.error) return res.status(400).json({ success: false, message: r.error });
        doc.set(r.data);
        await doc.save();
        return res.status(200).json({ success: true, data: doc });
      } catch (err) {
        if (err?.code === 11000) return res.status(409).json({ success: false, message: "That already exists." });
        if (err?.name === "ValidationError") return res.status(400).json({ success: false, message: "Invalid data" });
        console.error(`${Model.modelName} update error:`, err);
        return res.status(500).json({ success: false, message: "Server error" });
      }
    },

    async remove(req, res) {
      try {
        const owner = auth(req, res);
        if (!owner) return;
        const q = lookup(numberField, owner, req.params.id);
        const doc = q && (await Model.findOneAndDelete(q));
        if (!doc) return res.status(404).json({ success: false, message: "Not found" });
        return res.status(200).json({ success: true });
      } catch (err) {
        console.error(`${Model.modelName} delete error:`, err);
        return res.status(500).json({ success: false, message: "Server error" });
      }
    },
  };
}

async function isPro(userId) {
  const user = await User.findById(userId).select("email plan").lean();
  return effectivePlan(user) === "pro";
}

export const quotes = crud({ Model: Quote, numberField: "quoteNumber", prefix: "QT", clean: cleanQuote });
export const rentReceipts = crud({ Model: RentReceipt, numberField: "receiptNumber", prefix: "RR", clean: cleanRentReceipt });
export const employees = crud({
  Model: Employee,
  numberField: "_id", // looked up by id only; no document number
  clean: cleanEmployee,
  // Free accounts keep a couple of saved employees; Pro has no limit.
  async beforeCreate(req) {
    const count = await Employee.countDocuments({ owner: String(req.userId) });
    if (count >= FREE_EMPLOYEES && !(await isPro(req.userId))) {
      return {
        status: 402,
        body: { success: false, needsUpgrade: true, message: `Free accounts can save ${FREE_EMPLOYEES} employees.` },
      };
    }
    return null;
  },
});
export const salarySlips = crud({
  Model: SalarySlip,
  numberField: "slipNumber",
  prefix: "SS",
  clean: cleanSalarySlip,
  listFilter(req) {
    const f = {};
    const month = cleanMonth(queryString(req.query.month, 7));
    if (month) f.month = month;
    const emp = queryString(req.query.employeeId, 24);
    if (emp && isObjectIdString(emp)) f.employeeId = emp;
    return f;
  },
});

// POST /api/paperwork/salary-slips/batch { month }  (Pro)
// One slip per active employee who has none for that month, from the
// employee's saved earnings and deductions.
export async function batchSalarySlips(req, res) {
  try {
    if (!req.userId) return res.status(401).json({ success: false, message: "Authentication required" });
    const owner = String(req.userId);
    const month = cleanMonth(req.body?.month);
    if (!month) return res.status(400).json({ success: false, message: "Pick the month (YYYY-MM)." });
    if (!(await isPro(req.userId))) {
      return res.status(402).json({ success: false, needsUpgrade: true, message: "Monthly batch slips are part of Pro." });
    }

    const [staff, existing] = await Promise.all([
      Employee.find({ owner, active: true }).lean(),
      SalarySlip.find({ owner, month }).select("employeeId").lean(),
    ]);
    const done = new Set(existing.map((s) => s.employeeId));
    const days = daysInMonth(month);
    let created = 0;
    for (const emp of staff) {
      const id = String(emp._id);
      if (done.has(id)) continue;
      const snapshot = cleanEmployeeFields(emp);
      delete snapshot.email;
      const earnings = cleanAmounts(emp.earnings);
      const deductions = cleanAmounts(emp.deductions);
      try {
        await SalarySlip.create({
          owner,
          slipNumber: newNumber("SS"),
          employeeId: id,
          employee: snapshot,
          month,
          paidDays: days,
          lopDays: 0,
          earnings,
          deductions,
          ...slipFigures(earnings, deductions),
        });
        created++;
      } catch (err) {
        if (err?.code !== 11000) throw err; // made meanwhile in another tab
      }
    }
    return res.status(200).json({ success: true, data: { created, skipped: staff.length - created } });
  } catch (err) {
    console.error("batchSalarySlips error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
}

// POST /api/paperwork/quotes/:id/convert
// Turns a quote into a draft invoice (once). Images come from the profile.
export async function convertQuote(req, res) {
  try {
    if (!req.userId) return res.status(401).json({ success: false, message: "Authentication required" });
    const owner = String(req.userId);
    const q = lookup("quoteNumber", owner, req.params.id);
    const quote = q && (await Quote.findOne(q));
    if (!quote) return res.status(404).json({ success: false, message: "Not found" });
    if (quote.invoiceNumber) {
      return res.status(200).json({ success: true, data: { invoiceNumber: quote.invoiceNumber, quote } });
    }

    const profile = await BusinessProfile.findOne({ owner }).lean();
    const img = (v) => (v && v !== "null" ? safeImageUrl(v) : null);
    const invoice = await Invoice.create({
      _id: new mongoose.Types.ObjectId(),
      owner,
      invoiceNumber: await generateUniqueInvoiceNumber(),
      issueDate: new Date().toISOString().slice(0, 10),
      dueDate: "",
      fromBusinessName: quote.fromBusinessName || profile?.businessName || "",
      fromEmail: quote.fromEmail || profile?.email || "",
      fromAddress: quote.fromAddress || profile?.address || "",
      fromPhone: quote.fromPhone || profile?.phone || "",
      fromTaxId: quote.fromTaxId || profile?.taxId || "",
      client: quote.client,
      items: quote.items,
      currency: quote.currency,
      taxPercent: quote.taxPercent,
      ...computeTotals(quote.items, quote.taxPercent),
      status: "draft",
      logoDataUrl: img(profile?.logoUrl),
      stampDataUrl: img(profile?.stampUrl),
      signatureDataUrl: img(profile?.signatureUrl),
      signatureName: profile?.signatureOwnerName || "",
      signatureTitle: profile?.signatureOwnerTitle || "",
      notes: quote.notes ? `${quote.notes}\n\nAs quoted in ${quote.quoteNumber}.` : `As quoted in ${quote.quoteNumber}.`,
      brandColor: quote.brandColor || "",
      statusHistory: [{ status: "draft", at: new Date() }],
      reminderLog: [],
    });
    quote.status = "converted";
    quote.invoiceNumber = invoice.invoiceNumber;
    await quote.save();
    return res.status(201).json({ success: true, data: { invoiceNumber: invoice.invoiceNumber, quote } });
  } catch (err) {
    console.error("convertQuote error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
}
