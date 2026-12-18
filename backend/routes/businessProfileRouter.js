import express from 'express';
import multer from 'multer';
import path from 'path'
import fs from 'fs/promises';
import crypto from 'crypto';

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
       // Unguessable name: uploads are served publicly, so the name is the only protection.
       const unique = Date.now() + "-" + crypto.randomBytes(16).toString("hex");
       cb(null, `business-${unique}${IMAGE_TYPES[file.mimetype]}`);
    },
});

const upload = multer({
    storage,
    limits: { fileSize: MAX_FILE_SIZE, files: 3, fields: 30, fieldSize: 100 * 1024 },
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

// The MIME type above is whatever the client claims. Check the file's first
// bytes too, so a script or HTML file renamed to .png is rejected and deleted.
const SIGNATURES = {
    "image/png": (b) => b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
    "image/jpeg": (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
    "image/gif": (b) => b.length >= 6 && /^GIF8[79]a$/.test(b.subarray(0, 6).toString("latin1")),
    "image/webp": (b) => b.length >= 12 && b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP",
};

async function readHead(filePath) {
    const handle = await fs.open(filePath, "r");
    try {
        const buf = Buffer.alloc(12);
        const { bytesRead } = await handle.read(buf, 0, 12, 0);
        return buf.subarray(0, bytesRead);
    } finally {
        await handle.close();
    }
}

async function verifyImageContents(req, res, next) {
    const files = Object.values(req.files || {}).flat();
    try {
        for (const file of files) {
            const check = SIGNATURES[file.mimetype];
            if (!check || !check(await readHead(file.path))) {
                await Promise.all(files.map((f) => fs.unlink(f.path).catch(() => {})));
                return res.status(400).json({
                    success: false,
                    message: `${file.fieldname}: file is not a valid PNG, JPG, WEBP or GIF image`,
                });
            }
        }
        return next();
    } catch (err) {
        return next(err);
    }
}

// create
businessProfileRouter.post("/", handleUploads, verifyImageContents, createBusinessProfile);

// to update
businessProfileRouter.put("/:id", handleUploads, verifyImageContents, updateBusinessProfile);

businessProfileRouter.get("/me", getMyBusinessProfile);

export default businessProfileRouter;
