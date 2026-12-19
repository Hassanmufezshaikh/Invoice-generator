import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    passwordHash: { type: String, required: true },
    // "free" | "pro". There is no checkout yet: Pro is set by hand or through
    // the PRO_EMAILS env list (see lib/plan.js).
    plan: { type: String, enum: ["free", "pro"], default: "free" },
    // Invoice ids (as strings) whose recovery pack has been unlocked.
    recoveryInvoices: { type: [String], default: [] },
  },
  { timestamps: true }
);

const User = mongoose.models.User || mongoose.model("User", userSchema);

export default User;
