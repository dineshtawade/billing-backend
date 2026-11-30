const express = require("express");
const mongoose = require("mongoose");
const BusinessSettings = require("../models/BusinessSettings");
const MenuItem = require("../models/MenuItem");
const Order = require("../models/Order");
const requireAdmin = require("../middleware/requireAdmin");
const calculateTax = require("../utils/calculateTax");

const router = express.Router();
router.use(requireAdmin);

function parseDate(value) {
  if (typeof value !== "string" || !value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function roundMoney(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function makeInvoiceNo() {
  const date = new Date();
  const day = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, "0")}${String(
    date.getDate(),
  ).padStart(2, "0")}`;
  const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `FC-${day}-${suffix}`;
}

router.get("/summary", async (req, res, next) => {
  try {
    const start = parseDate(req.query.start);
    const end = parseDate(req.query.end);
    if (!start || !end || start >= end || end.getTime() - start.getTime() > 32 * 24 * 60 * 60 * 1000) {
      return res.status(400).json({ message: "Choose a valid month for the sales summary." });
    }

    const [summary = { sales: 0, bills: 0 }] = await Order.aggregate([
      { $match: { createdAt: { $gte: start, $lt: end } } },
      {
        $group: {
          _id: null,
          sales: { $sum: "$total" },
          bills: { $sum: 1 },
        },
      },
      { $project: { _id: 0, sales: 1, bills: 1 } },
    ]);

    return res.json({ summary });
  } catch (error) {
    return next(error);
  }
});

router.get("/", async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
    const orders = await Order.find().sort({ createdAt: -1 }).limit(limit).lean();
    return res.json({ orders });
  } catch (error) {
    return next(error);
  }
});

router.post("/", async (req, res, next) => {
  try {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({ message: "Send valid bill details." });
    }
    const {
      customerName,
      customerPhone = "",
      items,
      invoiceDiscountPercent = 0,
      paymentMethod,
    } = req.body;

    if (customerName != null && typeof customerName !== "string") {
      return res.status(400).json({ message: "Customer name must be text." });
    }
    if (typeof customerPhone !== "string") {
      return res.status(400).json({ message: "Customer phone must be text." });
    }
    const normalizedCustomerName = (customerName || "").trim();
    const normalizedCustomerPhone = customerPhone.trim();
    if (normalizedCustomerName.length > 80 || normalizedCustomerPhone.length > 20) {
      return res.status(400).json({ message: "Customer details are too long." });
    }
    if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
      return res.status(400).json({ message: "Add at least one item to the bill." });
    }
    const billDiscount = Number(invoiceDiscountPercent);
    if (!Number.isFinite(billDiscount) || billDiscount < 0 || billDiscount > 100) {
      return res.status(400).json({ message: "Bill discount must be between 0 and 100%." });
    }
    if (!["Cash", "UPI", "Card", "Other"].includes(paymentMethod)) {
      return res.status(400).json({ message: "Choose a valid payment method." });
    }

    const requestedIds = items.map((item) => item.menuItemId);
    if (requestedIds.some((id) => !mongoose.isValidObjectId(id))) {
      return res.status(400).json({ message: "A bill item is invalid. Refresh the menu and try again." });
    }
    const menuItems = await MenuItem.find({ _id: { $in: requestedIds }, available: true }).lean();
    const menuById = new Map(menuItems.map((item) => [String(item._id), item]));

    let subtotal = 0;
    const orderItems = [];
    for (const requested of items) {
      const menuItem = menuById.get(String(requested.menuItemId));
      const quantity = Number(requested.quantity);
      if (!menuItem) {
        return res.status(400).json({ message: "A selected item is unavailable. Refresh the menu." });
      }
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
        return res.status(400).json({ message: "Item quantity must be between 1 and 100." });
      }
      if (!["half", "full"].includes(requested.serving)) {
        return res.status(400).json({ message: "Choose half plate or full plate for every item." });
      }
      const unitPrice = requested.serving === "half" ? menuItem.halfPrice : menuItem.fullPrice;
      if (unitPrice == null) {
        return res.status(400).json({ message: `${menuItem.name} is not available in that serving size.` });
      }
      const lineTotal = roundMoney(
        unitPrice * quantity * (1 - Number(menuItem.discountPercent || 0) / 100),
      );
      subtotal = roundMoney(subtotal + lineTotal);
      orderItems.push({
        menuItemId: menuItem._id,
        name: menuItem.name,
        serving: requested.serving,
        servingLabel:
          (requested.serving === "half" ? menuItem.halfLabel : menuItem.fullLabel) ||
          (requested.serving === "half" ? "Half plate" : "Full plate"),
        quantity,
        unitPrice,
        discountPercent: Number(menuItem.discountPercent || 0),
        lineTotal,
      });
    }

    const invoiceDiscountAmount = roundMoney(subtotal * (billDiscount / 100));
    const amountAfterDiscount = roundMoney(subtotal - invoiceDiscountAmount);
    const businessSettings = (await BusinessSettings.findOne({ key: "default" }).lean()) || {
      businessName: "Khushi Food Center",
      businessAddress: "",
      gstin: "",
      gstEnabled: false,
      cgstRate: 0,
      sgstRate: 0,
      gstMode: "inclusive",
    };
    if (businessSettings.gstEnabled && (!businessSettings.gstin || businessSettings.cgstRate + businessSettings.sgstRate <= 0)) {
      return res.status(400).json({ message: "GST settings are incomplete. Update them before creating a bill." });
    }

    const cgstRate = businessSettings.gstEnabled ? businessSettings.cgstRate : 0;
    const sgstRate = businessSettings.gstEnabled ? businessSettings.sgstRate : 0;
    const { taxableAmount, cgstAmount, sgstAmount, taxTotal, total } = calculateTax(
      amountAfterDiscount,
      businessSettings,
    );

    const order = await Order.create({
      invoiceNo: makeInvoiceNo(),
      customerName: normalizedCustomerName,
      customerPhone: normalizedCustomerPhone,
      businessName: businessSettings.businessName,
      businessAddress: businessSettings.businessAddress,
      gstin: businessSettings.gstin,
      gstEnabled: businessSettings.gstEnabled,
      gstMode: businessSettings.gstMode,
      cgstRate,
      sgstRate,
      items: orderItems,
      subtotal,
      invoiceDiscountPercent: billDiscount,
      invoiceDiscountAmount,
      taxableAmount,
      cgstAmount,
      sgstAmount,
      taxTotal,
      total,
      paymentMethod,
    });
    return res.status(201).json({ order });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
