import express from "express";
import { waitlistLimiter } from "../middleware/security.js";
import { joinWaitlist } from "../controllers/recoveryController.js";

// Public: people can join from the pricing page and the calculator without an account.
const waitlistRouter = express.Router();

waitlistRouter.post("/", waitlistLimiter, joinWaitlist);

export default waitlistRouter;
