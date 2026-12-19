import validator from "validator";
import Invoice from "../models/invoiceModel.js";
import User from "../models/userModel.js";
import Waitlist from "../models/waitlistModel.js";
import { cleanString, queryString } from "../middleware/security.js";
import { FREE_RECOVERY_PACKS, effectivePlan } from "../lib/plan.js";

const FEATURES = ["recovery_pack", "pro"];

// The caller's own invoice, by ObjectId or invoice number; null if not theirs.
async function ownInvoice(userId, id) {
  if (typeof id !== "string" || !id) return null;
  const query = /^[0-9a-fA-F]{24}$/.test(id)
    ? { _id: id, owner: String(userId) }
    : { invoiceNumber: id, owner: String(userId) };
  return Invoice.findOne(query).select("_id").lean();
}

function status(user, invoiceId) {
  const plan = effectivePlan(user);
  const used = user.recoveryInvoices || [];
  return {
    plan,
    unlocked: plan === "pro" || used.includes(invoiceId),
    // Pro is always unlocked, so it has no count.
    freeLeft: plan === "pro" ? null : Math.max(0, FREE_RECOVERY_PACKS - used.length),
    recoveryUsed: used.length,
  };
}

// GET /api/recovery/status?invoiceId=...  (does not use the free pack)
export async function getRecoveryStatus(req, res) {
  try {
    const userId = req.userId;
    if (!userId) return res.status(401).json({ success: false, message: "Authentication required." });

    const invoice = await ownInvoice(userId, queryString(req.query.invoiceId, 64));
    if (!invoice) return res.status(404).json({ success: false, message: "Invoice not found" });

    const user = await User.findById(userId).lean();
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    return res.status(200).json({ success: true, data: status(user, String(invoice._id)) });
  } catch (err) {
    console.error("getRecoveryStatus error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
}

// POST /api/recovery/start { invoiceId }
// Unlocks the recovery pack for one invoice. Free accounts get
// FREE_RECOVERY_PACKS; after that, 402 { needsUpgrade: true }.
export async function startRecovery(req, res) {
  try {
    const userId = req.userId;
    if (!userId) return res.status(401).json({ success: false, message: "Authentication required." });

    const invoice = await ownInvoice(userId, cleanString(req.body?.invoiceId, "", 64));
    if (!invoice) return res.status(404).json({ success: false, message: "Invoice not found" });
    const invoiceId = String(invoice._id);

    let user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    const plan = effectivePlan(user);
    if (!(user.recoveryInvoices || []).includes(invoiceId)) {
      // The size check and the write are one atomic update, so two tabs can't
      // both spend the last free pack.
      const filter =
        plan === "pro"
          ? { _id: user._id }
          : { _id: user._id, [`recoveryInvoices.${FREE_RECOVERY_PACKS - 1}`]: { $exists: false } };
      const updated = await User.findOneAndUpdate(filter, { $addToSet: { recoveryInvoices: invoiceId } }, { new: true });
      if (updated) user = updated;
      else {
        user = await User.findById(userId);
        if (!(user?.recoveryInvoices || []).includes(invoiceId)) {
          return res.status(402).json({
            success: false,
            needsUpgrade: true,
            message: "You've used your free recovery pack.",
          });
        }
      }
    }

    return res.status(200).json({ success: true, data: status(user, invoiceId) });
  } catch (err) {
    console.error("startRecovery error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
}

// POST /api/waitlist { email, feature, source }  (public)
export async function joinWaitlist(req, res) {
  try {
    const body = req.body || {};
    const email = cleanString(body.email, "", 254).toLowerCase();
    const feature = cleanString(body.feature, "", 20);
    const source = cleanString(body.source, "", 40);

    if (!email || !validator.isEmail(email)) {
      return res.status(400).json({ success: false, message: "Enter a valid email address." });
    }
    if (!FEATURES.includes(feature)) {
      return res.status(400).json({ success: false, message: "Unknown feature." });
    }

    // Upsert: joining twice is fine and changes nothing.
    await Waitlist.updateOne(
      { email, feature },
      { $setOnInsert: { email, feature, source } },
      { upsert: true }
    );
    return res.status(200).json({ success: true, message: "You're on the list." });
  } catch (err) {
    if (err?.code === 11000) return res.status(200).json({ success: true, message: "You're on the list." });
    console.error("joinWaitlist error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
}
