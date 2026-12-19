import express from "express";
import { requireAuth } from "../middleware/requireAuth.js";
import { requireModule } from "../lib/modules.js";
import { getRecoveryStatus, startRecovery } from "../controllers/recoveryController.js";

const recoveryRouter = express.Router();

recoveryRouter.use(requireAuth, requireModule("getPaid"));
recoveryRouter.get("/status", getRecoveryStatus);
recoveryRouter.post("/start", startRecovery);

export default recoveryRouter;
