import mongoose from "mongoose";
import validator from "validator";

const { isLowercase } = validator;

const businessProfileSchema = new mongoose.Schema({
    owner: {type: String, required: true, index: true},

    businessName: {type: String, required:true},
    email: {type: String, required: false, trim: true, lowercase: true,default:""},
    address: {type: String, required: false, default: ""},
    phone:{type: String, required: false, default: ""},
    taxId:{type: String, required: false, default: ""}, // EIN (US) or VAT (Europe)


    // for images
    logoUrl:{type: String, required: false, default: "null"},
    stampUrl:{type: String, required: false, default: "null"},
    signatureUrl: {type: String, required: false, default:null},


    signatureOwnerName: {type: String, required: false, default:""},
    signatureOwnerTitle:{ type: String, required: false, default:""},

    defaultTaxPercent: {type: Number , required:false, default: 0}, // US sales tax varies by state

    // Accent colour for the invoice paper, sampled from the logo in the browser ("#RRGGBB" or "").
    brandColor: {type: String, required: false, default: ""},

    // India MSME details, used by the late-payment ("Get paid") documents.
    // A Udyam registration is what gives a supplier MSMED Act protection.
    udyamNumber: {type: String, required: false, default: ""},
    // "" (not set) | micro | small | medium. Only micro and small can file on MSME Samadhaan.
    enterpriseType: {type: String, required: false, enum: ["", "micro", "small", "medium"], default: ""},

},{
    timestamps:true
});

const BusinessProfile = mongoose.models.BusinessProfile || mongoose.model("BusinessProfile", businessProfileSchema);

export default BusinessProfile;