import express from 'express';

import { requireAuth } from '../middleware/requireAuth.js';
import { requireModule } from '../lib/modules.js';
import { createInvoice, deleteInvoice, getClients, getInvoiceById, getInvoices, logReminder, updateInvoice } from '../controllers/invoiceController.js';

const invoiceRouter = express.Router();

invoiceRouter.use(requireAuth);

invoiceRouter.get("/", getInvoices);
// Before "/:id", or "clients" would be read as an invoice id.
invoiceRouter.get("/clients", getClients);
invoiceRouter.get("/:id", getInvoiceById);
invoiceRouter.post("/", createInvoice);
invoiceRouter.put("/:id", updateInvoice);
invoiceRouter.post("/:id/reminders", requireModule("getPaid"), logReminder);
invoiceRouter.delete("/:id", deleteInvoice);

export default invoiceRouter;
