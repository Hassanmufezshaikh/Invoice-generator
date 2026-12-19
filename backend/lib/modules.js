import Setting from "../models/settingModel.js";

// Feature modules an admin can switch on or off as a whole. When a module is
// off its API answers 404 (as if it didn't exist) and the frontend hides its
// pages and links. Turning a module off never deletes its data.
export const MODULES = {
  getPaid: { default: true, label: "Get paid (reminders, MSMED interest, notices)" },
  paperwork: { default: false, label: "Paperwork kit (quotations, rent receipts, salary slips)" },
};

const KEY = "modules";
const CACHE_MS = 5000;
let cache = null;

function withDefaults(stored = {}) {
  const out = {};
  for (const [name, def] of Object.entries(MODULES)) {
    out[name] = typeof stored[name] === "boolean" ? stored[name] : def.default;
  }
  return out;
}

// Current switches, cached for a few seconds so every request doesn't hit Mongo.
export async function getModules() {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.value;
  const doc = await Setting.findOne({ key: KEY }).lean();
  const value = {
    modules: withDefaults(doc?.value),
    updatedAt: doc?.updatedAt || null,
    updatedBy: doc?.updatedBy || "",
  };
  cache = { at: Date.now(), value };
  return value;
}

// Only known module names with boolean values are stored.
export async function setModules(changes, updatedBy) {
  const current = (await getModules()).modules;
  const next = { ...current };
  for (const name of Object.keys(MODULES)) {
    if (typeof changes?.[name] === "boolean") next[name] = changes[name];
  }
  await Setting.findOneAndUpdate(
    { key: KEY },
    { $set: { value: next, updatedBy } },
    { upsert: true, new: true }
  );
  cache = null;
  return getModules();
}

// Route guard: 404 when the module is off, so a switched-off module looks
// exactly like one that doesn't exist.
export function requireModule(name) {
  return async function moduleGuard(req, res, next) {
    try {
      const { modules } = await getModules();
      if (!modules[name]) return res.status(404).json({ success: false, message: "Not found" });
      return next();
    } catch (err) {
      console.error("requireModule error:", err);
      return res.status(500).json({ success: false, message: "Server error" });
    }
  };
}
