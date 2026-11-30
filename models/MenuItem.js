const mongoose = require("mongoose");

const menuItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    category: { type: String, trim: true, maxlength: 40, default: "Other" },
    halfPrice: { type: Number, min: 0, default: null },
    fullPrice: { type: Number, min: 0, default: null },
    halfLabel: { type: String, trim: true, maxlength: 30, default: "Half plate" },
    fullLabel: { type: String, trim: true, maxlength: 30, default: "Full plate" },
    discountPercent: { type: Number, min: 0, max: 100, default: 0 },
    available: { type: Boolean, default: true },
    isSample: { type: Boolean, default: false },
  },
  { timestamps: true },
);

menuItemSchema.pre("validate", function validateServingPrices(next) {
  if (this.halfPrice == null && this.fullPrice == null) {
    this.invalidate("fullPrice", "Add a half-plate or full-plate price.");
  }
  next();
});

module.exports = mongoose.model("MenuItem", menuItemSchema);
