import express from 'express';
import multer from 'multer';
import path from 'path'

import { requireAuth } from '../middleware/requireAuth.js';
import { createBusinessProfile, getMyBusinessProfile, updateBusinessProfile } from '../controllers/businessProfileController.js';

const businessProfileRouter = express.Router();

businessProfileRouter.use(requireAuth);

// Only images are accepted. The saved extension comes from the MIME type,
// not the uploaded file name, so nothing but images is ever served from /uploads.
const IMAGE_TYPES = {
    "image/png": ".png",
    "image/jpeg": ".jpg",
    "image/webp": ".webp",
    "image/gif": ".gif",
};
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB, as the UI states

// multer setup
const storage = multer.diskStorage({
    destination: (req, file, cb) =>{
        cb(null,path.join(process.cwd(),"uploads"));
    },
    filename:(req, file, cb)=>{
       const unique = Date.now() + "-" + Math.round(Math.random() * 1e9);
       cb(null, `business-${unique}${IMAGE_TYPES[file.mimetype]}`);
    },
});

const upload = multer({
    storage,
    limits: { fileSize: MAX_FILE_SIZE },
    fileFilter: (req, file, cb) => {
        if (IMAGE_TYPES[file.mimetype]) return cb(null, true);
        const err = new Error(`${file.fieldname}: only PNG, JPG, WEBP or GIF images are allowed`);
        err.status = 400;
        cb(err);
    },
});

// The frontend sends logo/stamp/signature; logoName/stampName/signatureNameMeta
// are the legacy names. The controller reads both, so accept both here.
const uploadFields = upload.fields([
    {name: "logo", maxCount:1},
    {name: "stamp", maxCount:1},
    {name: "signature", maxCount:1},
    {name: "logoName", maxCount:1},
    {name: "stampName", maxCount:1},
    {name: "signatureNameMeta", maxCount:1},
]);

// Run multer and turn its errors into a JSON 400 instead of Express's HTML stack trace.
function handleUploads(req, res, next) {
    uploadFields(req, res, (err) => {
        if (!err) return next();
        let message = err.message || "Upload failed";
        if (err instanceof multer.MulterError) {
            if (err.code === "LIMIT_FILE_SIZE") message = `${err.field}: file is larger than 5 MB`;
            else if (err.code === "LIMIT_UNEXPECTED_FILE") message = `Unexpected upload field "${err.field}"`;
        }
        return res.status(400).json({ success: false, message });
    });
}

// create
businessProfileRouter.post("/", handleUploads, createBusinessProfile);

// to update
businessProfileRouter.put("/:id", handleUploads, updateBusinessProfile);

businessProfileRouter.get("/me", getMyBusinessProfile);

export default businessProfileRouter;
