const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema(
  {
    menuItemId: { type: mongoose.Schema.Types.ObjectId, required: true },
    name: { type: String, required: true },
    serving: { type: String, enum: ["half", "full"], required: true },
    servingLabel: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    discountPercent: { type: Number, required: true, min: 0, max: 100 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const orderSchema = new mongoose.Schema(
  {
    invoiceNo: { type: String, required: true, unique: true },
    customerName: { type: String, trim: true, maxlength: 80, default: "" },
    customerPhone: { type: String, trim: true, maxlength: 20, default: "" },
    businessName: { type: String, trim: true, maxlength: 80, default: "" },
    businessAddress: { type: String, trim: true, maxlength: 300, default: "" },
    gstin: { type: String, trim: true, uppercase: true, maxlength: 15, default: "" },
    gstEnabled: { type: Boolean, default: false },
    gstMode: { type: String, enum: ["inclusive", "exclusive"], default: "inclusive" },
    cgstRate: { type: Number, min: 0, max: 100, default: 0 },
    sgstRate: { type: Number, min: 0, max: 100, default: 0 },
    items: { type: [orderItemSchema], required: true },
    subtotal: { type: Number, required: true, min: 0 },
    invoiceDiscountPercent: { type: Number, required: true, min: 0, max: 100 },
    invoiceDiscountAmount: { type: Number, required: true, min: 0 },
    taxableAmount: { type: Number, required: true, min: 0 },
    cgstAmount: { type: Number, required: true, min: 0 },
    sgstAmount: { type: Number, required: true, min: 0 },
    taxTotal: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
    paymentMethod: { type: String, enum: ["Cash", "UPI", "Card", "Other"], required: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Order", orderSchema);
