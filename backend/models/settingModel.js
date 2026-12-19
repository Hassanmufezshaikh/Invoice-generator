import mongoose from "mongoose";

// App-wide settings, one document per key (e.g. "modules"). Written only by
// admins through /api/admin.
const settingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    value: { type: mongoose.Schema.Types.Mixed, default: {} },
    updatedBy: { type: String, default: "" },
  },
  { timestamps: true, minimize: false }
);

const Setting = mongoose.models.Setting || mongoose.model("Setting", settingSchema);
export default Setting;
