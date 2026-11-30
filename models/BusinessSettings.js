const mongoose = require("mongoose");

const businessSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: "default" },
    businessName: { type: String, required: true, trim: true, maxlength: 80, default: "Khushi Food Center" },
    businessAddress: { type: String, trim: true, maxlength: 300, default: "" },
    gstin: { type: String, trim: true, uppercase: true, maxlength: 15, default: "" },
    gstEnabled: { type: Boolean, default: false },
    cgstRate: { type: Number, min: 0, max: 100, default: 0 },
    sgstRate: { type: Number, min: 0, max: 100, default: 0 },
    gstMode: { type: String, enum: ["inclusive", "exclusive"], default: "inclusive" },
  },
  { timestamps: true },
);

module.exports = mongoose.model("BusinessSettings", businessSettingsSchema);
