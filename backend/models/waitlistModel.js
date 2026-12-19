import mongoose from "mongoose";

// People who asked for a paid feature before checkout exists. One entry per
// email and feature; counting them is the go/no-go signal for payments.
const waitlistSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, trim: true, lowercase: true },
    feature: { type: String, enum: ["recovery_pack", "pro"], required: true },
    // Where they signed up: "panel", "document", "calculator", "pricing"...
    source: { type: String, default: "" },
  },
  { timestamps: true }
);

waitlistSchema.index({ email: 1, feature: 1 }, { unique: true });

const Waitlist = mongoose.models.Waitlist || mongoose.model("Waitlist", waitlistSchema);
export default Waitlist;
