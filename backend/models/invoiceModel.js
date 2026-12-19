import mongoose from "mongoose";

const ItemSchema = new mongoose.Schema({
    id:{
        type:String,
        required: true
    },
    description:{
       type: String,
       required: true

    },
    qty:{
        type: Number,
        required: true,
        default:1
    },
    unitPrice:{
        type: Number, 
        required: true,
        default:0
    }
},{
    _id: false
})

// thr invoice schema
const invoiceSchema = new mongoose.Schema({
    owner:{
       type: String,
       required: true,
       index: true
    },   
    // it must be unique for each
    invoiceNumber:{
        type:String,
        required: true,
        index: true
    },
    issueDate:{
        type: String,
        required: true
    },
    dueDate:{
        type:String,
        default: ""
    },
    //Business info
    fromBusinessName: { type: String, default: "" },
    fromEmail: { type: String, default: "" },
    fromAddress: { type: String, default: "" },
    fromPhone: { type: String, default: "" },
    fromTaxId: { type: String, default: "" }, // EIN for US, VAT for Europe

      // Client info
    client: {
      name: { type: String, default: "" },
      email: { type: String, default: "" },
      address: { type: String, default: "" },
      phone: { type: String, default: "" },
      taxId: { type: String, default: "" }, // GSTIN or PAN
    },

    items: {
        type: [ItemSchema],
        default: [],
    },

    currency: { type: String, default: "USD" }, // USD | EUR | INR, enforced by the controller
    status: { type: String, enum: ["draft", "unpaid", "paid", "overdue"], default: "draft" },

    // Every status the invoice has had, oldest first. Written by the server only.
    statusHistory: {
      type: [
        new mongoose.Schema(
          {
            status: { type: String, enum: ["draft", "unpaid", "paid", "overdue"], required: true },
            at: { type: Date, required: true },
          },
          { _id: false }
        ),
      ],
      default: [],
    },

    // Reminders the user sent from the "Get paid" panel, oldest first.
    // Written by POST /api/invoices/:id/reminders only.
    reminderLog: {
      type: [
        new mongoose.Schema(
          {
            stage: {
              type: String,
              enum: ["before", "due", "friendly", "firm", "final", "legal", "notice"],
              required: true,
            },
            channel: { type: String, enum: ["whatsapp", "email", "copy", "print"], required: true },
            at: { type: Date, required: true },
          },
          { _id: false }
        ),
      ],
      default: [],
    },

    notes: { type: String, default: "" },
    // Accent colour for this invoice ("#RRGGBB"); "" uses the profile's brand colour.
    brandColor: { type: String, default: "" },

    // FOR ASSETS HANDLE
        logoDataUrl: { type: String, default: null },
    stampDataUrl: { type: String, default: null },
    signatureDataUrl: { type: String, default: null },

    signatureName: { type: String, default: "" },
    signatureTitle: { type: String, default: "" },

    taxPercent: { type: Number, default: 0 }, // US sales tax varies by state, default to 0

    subtotal: { type: Number, default: 0 },
    tax: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
},{
    timestamps:true
});

const Invoice = mongoose.models.Invoice || mongoose.model("Invoice", invoiceSchema);
export default Invoice;