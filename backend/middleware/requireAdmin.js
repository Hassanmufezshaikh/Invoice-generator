import User from "../models/userModel.js";
import { isAdminEmail } from "../lib/admin.js";

// Use after requireAuth. Reads the email from the database, not the token, and
// answers 404 to everyone else so the admin API isn't advertised.
export async function requireAdmin(req, res, next) {
  try {
    const user = await User.findById(req.userId).select("email").lean();
    if (!user || !isAdminEmail(user.email)) {
      return res.status(404).json({ success: false, message: "Not found" });
    }
    req.adminEmail = user.email;
    return next();
  } catch (err) {
    console.error("requireAdmin error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
}
