import mongoose from "mongoose";

// Paperwork kit: quotations, rent receipts, employees and salary slips.
// Every record belongs to one user (`owner`), like invoices.

const lineSchema = new mongoose.Schema(
  { id: String, description: String, qty: Number, unitPrice: Number },
  { _id: false }
);
const partySchema = new mongoose.Schema(
  { name: String, email: String, address: String, phone: String, taxId: String },
  { _id: false }
);
const amountSchema = new mongoose.Schema({ label: String, amount: Number }, { _id: false });

const quoteSchema = new mongoose.Schema(
  {
    owner: { type: String, required: true, index: true },
    quoteNumber: { type: String, required: true },
    issueDate: { type: String, default: "" },
    validUntil: { type: String, default: "" },
    fromBusinessName: { type: String, default: "" },
    fromEmail: { type: String, default: "" },
    fromAddress: { type: String, default: "" },
    fromPhone: { type: String, default: "" },
    fromTaxId: { type: String, default: "" },
    client: { type: partySchema, default: () => ({}) },
    items: { type: [lineSchema], default: [] },
    currency: { type: String, default: "INR" },
    taxPercent: { type: Number, default: 0 },
    subtotal: { type: Number, default: 0 },
    tax: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    notes: { type: String, default: "" },
    brandColor: { type: String, default: "" },
    status: { type: String, enum: ["draft", "sent", "accepted", "declined", "converted"], default: "draft" },
    // Set when the quote was turned into an invoice.
    invoiceNumber: { type: String, default: "" },
  },
  { timestamps: true }
);
quoteSchema.index({ owner: 1, quoteNumber: 1 }, { unique: true });

// One record = one set of monthly receipts (1 to 12 months).
const rentReceiptSchema = new mongoose.Schema(
  {
    owner: { type: String, required: true, index: true },
    receiptNumber: { type: String, required: true },
    tenantName: { type: String, required: true },
    landlordName: { type: String, required: true },
    landlordPan: { type: String, default: "" },
    landlordAddress: { type: String, default: "" },
    propertyAddress: { type: String, required: true },
    monthlyRent: { type: Number, required: true },
    startMonth: { type: String, required: true }, // YYYY-MM
    months: { type: Number, default: 1 },
    paymentMode: { type: String, enum: ["cash", "upi", "bank", "cheque"], default: "upi" },
    paymentDay: { type: Number, default: 1 },
    signatureDataUrl: { type: String, default: null },
    notes: { type: String, default: "" },
  },
  { timestamps: true }
);
rentReceiptSchema.index({ owner: 1, receiptNumber: 1 }, { unique: true });

const employeeSchema = new mongoose.Schema(
  {
    owner: { type: String, required: true, index: true },
    name: { type: String, required: true },
    employeeCode: { type: String, default: "" },
    designation: { type: String, default: "" },
    department: { type: String, default: "" },
    email: { type: String, default: "" },
    pan: { type: String, default: "" },
    uan: { type: String, default: "" },
    dateOfJoining: { type: String, default: "" },
    bankName: { type: String, default: "" },
    // Only the last 4 digits of the bank account are ever stored.
    accountLast4: { type: String, default: "" },
    earnings: { type: [amountSchema], default: [] },
    deductions: { type: [amountSchema], default: [] },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const salarySlipSchema = new mongoose.Schema(
  {
    owner: { type: String, required: true, index: true },
    slipNumber: { type: String, required: true },
    employeeId: { type: String, required: true },
    // Copy of the employee's details when the slip was made.
    employee: {
      type: new mongoose.Schema(
        {
          name: String,
          employeeCode: String,
          designation: String,
          department: String,
          pan: String,
          uan: String,
          dateOfJoining: String,
          bankName: String,
          accountLast4: String,
        },
        { _id: false }
      ),
      default: () => ({}),
    },
    month: { type: String, required: true }, // YYYY-MM
    paidDays: { type: Number, default: 0 },
    lopDays: { type: Number, default: 0 },
    earnings: { type: [amountSchema], default: [] },
    deductions: { type: [amountSchema], default: [] },
    gross: { type: Number, default: 0 },
    totalDeductions: { type: Number, default: 0 },
    netPay: { type: Number, default: 0 },
    notes: { type: String, default: "" },
  },
  { timestamps: true }
);
salarySlipSchema.index({ owner: 1, employeeId: 1, month: 1 }, { unique: true });
salarySlipSchema.index({ owner: 1, slipNumber: 1 }, { unique: true });

const model = (name, schema) => mongoose.models[name] || mongoose.model(name, schema);
export const Quote = model("Quote", quoteSchema);
export const RentReceipt = model("RentReceipt", rentReceiptSchema);
export const Employee = model("Employee", employeeSchema);
export const SalarySlip = model("SalarySlip", salarySlipSchema);
