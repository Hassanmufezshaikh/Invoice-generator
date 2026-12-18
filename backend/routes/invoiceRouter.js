import express from 'express';

import { requireAuth } from '../middleware/requireAuth.js';
import { createInvoice, deleteInvoice, getClients, getInvoiceById, getInvoices, updateInvoice } from '../controllers/invoiceController.js';

const invoiceRouter = express.Router();

invoiceRouter.use(requireAuth);

invoiceRouter.get("/", getInvoices);
// Before "/:id", or "clients" would be read as an invoice id.
invoiceRouter.get("/clients", getClients);
invoiceRouter.get("/:id", getInvoiceById);
invoiceRouter.post("/", createInvoice);
invoiceRouter.put("/:id", updateInvoice);
invoiceRouter.delete("/:id", deleteInvoice);

export default invoiceRouter;
