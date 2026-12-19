import express from "express";
import { requireAuth } from "../middleware/requireAuth.js";
import { requireAdmin } from "../middleware/requireAdmin.js";
import { adminGetModules, adminSetModules, listModules } from "../controllers/moduleController.js";

export const moduleRouter = express.Router();
moduleRouter.get("/", listModules);

export const adminRouter = express.Router();
adminRouter.use(requireAuth, requireAdmin);
adminRouter.get("/modules", adminGetModules);
adminRouter.put("/modules", adminSetModules);
