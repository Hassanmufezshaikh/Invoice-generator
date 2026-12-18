import mongoose from "mongoose";
import BusinessProfile from "../models/businessProfileModel.js";
import { cleanString, safeImageUrl } from "../middleware/security.js";

// Only a plain #RRGGBB colour is stored; anything else becomes "" (no accent).
function cleanBrandColor(value) {
  const s = typeof value === "string" ? value.trim() : "";
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s.toUpperCase() : "";
}

// "UDYAM-MH-01-0001234": keep only letters, digits and dashes, upper-cased.
function cleanUdyam(value) {
  return cleanString(value, "", 40).toUpperCase().replace(/[^A-Z0-9-]/g, "");
}

const ENTERPRISE_TYPES = ["micro", "small", "medium"];
function cleanEnterpriseType(value) {
  const s = cleanString(value, "", 10).toLowerCase();
  return ENTERPRISE_TYPES.includes(s) ? s : "";
}

const API_BASE = 'http://localhost:4000';

function cleanTaxPercent(value) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(Math.max(n, 0), 100) : 0;
}

// file to url

function uploadedFilesToUrls(req) {
  const urls = {};
  if (!req.files) return urls;

  const logoArr = req.files.logoName || req.files.logo || [];
  const stampArr = req.files.stampName || req.files.stamp || [];
  const sigArr = req.files.signatureNameMeta || req.files.signature || [];

  if (logoArr[0]) urls.logoUrl = `${API_BASE}/uploads/${logoArr[0].filename}`;
  if (stampArr[0]) urls.stampUrl = `${API_BASE}/uploads/${stampArr[0].filename}`;
  if (sigArr[0]) urls.signatureUrl = `${API_BASE}/uploads/${sigArr[0].filename}`;

  return urls;
}

// create a business profile
export async function createBusinessProfile(req,res) {
    try {
       const userId = req.userId;

       if(!userId){
        return res.status(401).json({
          success:false,
          message: "Authentication required" 
        })
       }

       const body = req.body || {};
        const fileUrls = uploadedFilesToUrls(req);

            const profile = new BusinessProfile({
      owner: userId,
      businessName: cleanString(body.businessName, "", 200) || "ABC Solutions",
      email: cleanString(body.email, "", 254),
      address: cleanString(body.address, "", 1000),
      phone: cleanString(body.phone, "", 50),
      taxId: cleanString(body.taxId || body.gst, "", 64), // Support legacy GST field
      logoUrl: fileUrls.logoUrl || safeImageUrl(body.logoUrl) || null,
      stampUrl: fileUrls.stampUrl || safeImageUrl(body.stampUrl) || null,
      signatureUrl: fileUrls.signatureUrl || safeImageUrl(body.signatureUrl) || null,
      signatureOwnerName: cleanString(body.signatureOwnerName, "", 200),
      signatureOwnerTitle: cleanString(body.signatureOwnerTitle, "", 200),
      defaultTaxPercent:
        body.defaultTaxPercent !== undefined ? cleanTaxPercent(body.defaultTaxPercent) : 0,
      brandColor: cleanBrandColor(body.brandColor),
      udyamNumber: cleanUdyam(body.udyamNumber),
      enterpriseType: cleanEnterpriseType(body.enterpriseType),
    });

    const saved = await profile.save();
    return res.status(201).json({
        success: true,
        data: saved,
        message: "Business Profile Created"
    })

    } 
    
    catch (err) {
      console.error("CreateBusiness Profile error:", err);
        return res.status(500).json({
            success:false,
            message: "Server Error"
        })
    }
}

// to update business profile
export async function updateBusinessProfile(req,res){
   try {
     const userId = req.userId;

     if(!userId){
        return res.status(401).json({
            success: false,
            message: "Authentication required"
        })
     }

     const {id} = req.params;
     const body = req.body || {};
     const fileUrls = uploadedFilesToUrls(req);

      // Owner-scoped lookup: someone else's profile is indistinguishable from
      // a missing one, and a malformed id is a 404 rather than a 500.
      const existing = mongoose.isValidObjectId(id)
        ? await BusinessProfile.findOne({ _id: id, owner: String(userId) })
        : null;
      if(!existing) return res.status(404).json({
        success:false,
        message: "Business profile not found"
      })

      const update = {};
      if (body.businessName !== undefined) update.businessName = cleanString(body.businessName, existing.businessName, 200) || existing.businessName;
    if (body.email !== undefined) update.email = cleanString(body.email, "", 254);
    if (body.address !== undefined) update.address = cleanString(body.address, "", 1000);
    if (body.phone !== undefined) update.phone = cleanString(body.phone, "", 50);
    if (body.taxId !== undefined) update.taxId = cleanString(body.taxId, "", 64);
    else if (body.gst !== undefined) update.taxId = cleanString(body.gst, "", 64); // Support legacy GST field

    if (fileUrls.logoUrl) update.logoUrl = fileUrls.logoUrl;
    else if (body.logoUrl !== undefined) update.logoUrl = safeImageUrl(body.logoUrl);

    if (fileUrls.stampUrl) update.stampUrl = fileUrls.stampUrl;
    else if (body.stampUrl !== undefined) update.stampUrl = safeImageUrl(body.stampUrl);

    if (fileUrls.signatureUrl) update.signatureUrl = fileUrls.signatureUrl;
    else if (body.signatureUrl !== undefined) update.signatureUrl = safeImageUrl(body.signatureUrl);

    if (body.signatureOwnerName !== undefined) update.signatureOwnerName = cleanString(body.signatureOwnerName, "", 200);
    if (body.signatureOwnerTitle !== undefined) update.signatureOwnerTitle = cleanString(body.signatureOwnerTitle, "", 200);
    if (body.defaultTaxPercent !== undefined) update.defaultTaxPercent = cleanTaxPercent(body.defaultTaxPercent);
    if (body.brandColor !== undefined) update.brandColor = cleanBrandColor(body.brandColor);
    if (body.udyamNumber !== undefined) update.udyamNumber = cleanUdyam(body.udyamNumber);
    if (body.enterpriseType !== undefined) update.enterpriseType = cleanEnterpriseType(body.enterpriseType);

    const updated = await BusinessProfile.findByIdAndUpdate(existing._id,{ $set: update },{
   new: true,
   runValidators:true
    });

    return res.status(200).json({
        success: true,
        data: updated,
        message: "Profile updated"
    })

   } 
   
   catch (err) {
      console.error("UpdateBusiness Profile error:", err);
        return res.status(500).json({
            success:false,
            message: "Server Error"
        })
    } 
}

// to get mybusiness profile
export async function getMyBusinessProfile(req,res){
    try {
          const userId = req.userId;

     if(!userId){
        return res.status(401).json({
            success: false,
            message: "Authentication required"
        })
     }
        const profile = await BusinessProfile.findOne({owner: userId}).lean();
        if(!profile){
             return res.status(204).json({
            success: false,
            message: "No profile found"
        })
        }
         return res.status(200).json({
            success: true,
            data: profile
        });


    } 
    
     catch (err) {
      console.error("GetMyBusiness Profile error:", err);
        return res.status(500).json({
            success:false,
            message: "Server Error"
        })
    } 
}