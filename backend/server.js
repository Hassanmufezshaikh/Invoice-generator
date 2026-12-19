import express from "express";
import cors from "cors";
import helmet from "helmet";
import "dotenv/config";
import fs from "fs";
import { connectDB } from "./config/db.js";
import path from "path";
import authRouter from "./routes/authRouter.js";
import invoiceRouter from "./routes/invoiceRouter.js";
import businessProfileRouter from "./routes/businessProfileRouter.js";
import aiInvoiceRouter from "./routes/aiInvoiceRouter.js";
import recoveryRouter from "./routes/recoveryRouter.js";
import waitlistRouter from "./routes/waitlistRouter.js";
import paperworkRouter from "./routes/paperworkRouter.js";
import { moduleRouter, adminRouter } from "./routes/moduleRouter.js";
import { apiLimiter, csrfProtection, ALLOWED_ORIGIN } from "./middleware/security.js";

const app = express();
const port = Number(process.env.PORT) || 4000;
const uploadsDir = path.join(process.cwd(), "uploads");
fs.mkdirSync(uploadsDir, { recursive: true });

// Set TRUST_PROXY (e.g. "1") only when running behind a reverse proxy, so the
// rate limiter sees the real client IP instead of the proxy's.
if (process.env.TRUST_PROXY) app.set("trust proxy", Number(process.env.TRUST_PROXY) || 1);

// MIDDLEAWARE
app.disable("x-powered-by");
app.use(
  helmet({
    // Uploaded images are shown by the frontend on another origin (:5173).
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);
app.use(
  cors({
    // Exact origin (never "*" or reflected): the session cookie is sent with
    // credentialed requests, so only the frontend may read the responses.
    origin: ALLOWED_ORIGIN,
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  }),
);

// Invoices may carry base64 logo/stamp/signature images, so they get a large
// body limit; every other route gets a small one.
app.use("/api/invoices", express.json({ limit: "20mb" }));
// Rent receipts may carry a small signature image (data URL).
app.use("/api/paperwork", express.json({ limit: "1mb" }));
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ limit: "100kb", extended: false }));

// DB
connectDB();

// ROUTE
app.use(
  "/uploads",
  express.static(uploadsDir, {
    dotfiles: "deny",
    index: false,
    setHeaders: (res) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Content-Security-Policy", "default-src 'none'; sandbox");
    },
  }),
);

app.use("/api", apiLimiter);
app.use("/api", csrfProtection);
app.use("/api/auth", authRouter);
app.use("/api/invoices", invoiceRouter); // plural
app.use("/api/businessProfile", businessProfileRouter);
app.use("/api/ai", aiInvoiceRouter);
app.use("/api/recovery", recoveryRouter);
app.use("/api/waitlist", waitlistRouter);
app.use("/api/modules", moduleRouter);
app.use("/api/admin", adminRouter);
app.use("/api/paperwork", paperworkRouter);

app.get("/", (req, res) => {
  res.send("API WORKING");
});

app.use("/api", (req, res) => {
  res.status(404).json({ success: false, message: "Not found" });
});

// Last-resort handler: never send stack traces to the client.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error("Unhandled error:", err);
  const message =
    err.type === "entity.too.large"
      ? "Request body is too large"
      : err.type === "entity.parse.failed"
        ? "Malformed JSON body"
        : status >= 500
          ? "Server error"
          : err.message || "Bad request";
  res.status(status).json({ success: false, message });
});

app.listen(port, () => {
  console.log(`Server Started on http://localhost:${port}`);
});
