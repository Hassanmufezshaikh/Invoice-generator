import { MODULES, getModules, setModules } from "../lib/modules.js";

// GET /api/modules  (public: the frontend needs it to hide pages and links)
export async function listModules(req, res) {
  try {
    const { modules } = await getModules();
    return res.status(200).json({ success: true, data: { modules } });
  } catch (err) {
    console.error("listModules error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
}

// GET /api/admin/modules  (admin)
export async function adminGetModules(req, res) {
  try {
    const state = await getModules();
    const labels = Object.fromEntries(Object.entries(MODULES).map(([k, v]) => [k, v.label]));
    return res.status(200).json({ success: true, data: { ...state, labels } });
  } catch (err) {
    console.error("adminGetModules error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
}

// PUT /api/admin/modules { getPaid?: boolean, paperwork?: boolean }  (admin)
export async function adminSetModules(req, res) {
  try {
    const body = req.body || {};
    const known = Object.keys(MODULES);
    const sent = Object.keys(body);
    if (!sent.length || sent.some((k) => !known.includes(k) || typeof body[k] !== "boolean")) {
      return res.status(400).json({ success: false, message: `Send booleans for: ${known.join(", ")}` });
    }
    const state = await setModules(body, req.adminEmail);
    console.info(`modules changed by ${req.adminEmail}:`, JSON.stringify(body));
    return res.status(200).json({ success: true, data: state });
  } catch (err) {
    console.error("adminSetModules error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
}
