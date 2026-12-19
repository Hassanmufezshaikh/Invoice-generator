import express from "express";
import { requireAuth } from "../middleware/requireAuth.js";
import { requireModule } from "../lib/modules.js";
import {
  batchSalarySlips,
  convertQuote,
  employees,
  quotes,
  rentReceipts,
  salarySlips,
} from "../controllers/paperworkController.js";

// Paperwork kit. The whole router answers 404 while the module is off.
const paperworkRouter = express.Router();
paperworkRouter.use(requireAuth, requireModule("paperwork"));

function mount(path, h) {
  paperworkRouter.get(path, h.list);
  paperworkRouter.post(path, h.create);
  paperworkRouter.get(`${path}/:id`, h.get);
  paperworkRouter.put(`${path}/:id`, h.update);
  paperworkRouter.delete(`${path}/:id`, h.remove);
}

// Before the generic routes, or "batch" would be read as an id.
paperworkRouter.post("/salary-slips/batch", batchSalarySlips);
paperworkRouter.post("/quotes/:id/convert", convertQuote);
mount("/quotes", quotes);
mount("/rent-receipts", rentReceipts);
mount("/employees", employees);
mount("/salary-slips", salarySlips);

export default paperworkRouter;
