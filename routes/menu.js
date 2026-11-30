const express = require("express");
const MenuItem = require("../models/MenuItem");
const requireAdmin = require("../middleware/requireAdmin");

const router = express.Router();
router.use(requireAdmin);

function invalidInput(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function getMenuFields(body) {
  const { name, category, halfPrice, fullPrice, halfLabel, fullLabel, discountPercent, available } = body;
  const fields = {
    name: typeof name === "string" ? name.trim() : "",
    category: typeof category === "string" && category.trim() ? category.trim() : "Other",
    halfPrice: halfPrice === "" || halfPrice == null ? null : Number(halfPrice),
    fullPrice: fullPrice === "" || fullPrice == null ? null : Number(fullPrice),
    halfLabel: typeof halfLabel === "string" && halfLabel.trim() ? halfLabel.trim() : "Half plate",
    fullLabel: typeof fullLabel === "string" && fullLabel.trim() ? fullLabel.trim() : "Full plate",
    discountPercent: Number(discountPercent || 0),
    available: available !== false,
    isSample: false,
  };
  if (!fields.name) throw invalidInput("Food name is required.");
  if (
    (fields.halfPrice != null && (!Number.isFinite(fields.halfPrice) || fields.halfPrice < 0)) ||
    (fields.fullPrice != null && (!Number.isFinite(fields.fullPrice) || fields.fullPrice < 0)) ||
    !Number.isFinite(fields.discountPercent) ||
    fields.discountPercent < 0 ||
    fields.discountPercent > 100
  ) {
    throw invalidInput("Enter valid prices and a discount between 0 and 100%.");
  }
  if (fields.halfPrice == null && fields.fullPrice == null) {
    throw invalidInput("Add a half-plate or full-plate price.");
  }
  return fields;
}

router.get("/", async (_req, res, next) => {
  try {
    const items = await MenuItem.find().sort({ category: 1, name: 1 }).lean();
    return res.json({ items });
  } catch (error) {
    return next(error);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const item = await MenuItem.create(getMenuFields(req.body));
    return res.status(201).json({ item });
  } catch (error) {
    return next(error);
  }
});

router.patch("/:id", async (req, res, next) => {
  try {
    const existing = await MenuItem.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: "Menu item not found." });
    if (existing.isSample && req.body.reviewedSamplePrices !== true) {
      return res.status(400).json({ message: "Review and confirm this sample item's prices before saving it." });
    }

    const item = await MenuItem.findByIdAndUpdate(req.params.id, getMenuFields(req.body), {
      new: true,
      runValidators: true,
    });
    return res.json({ item });
  } catch (error) {
    return next(error);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const item = await MenuItem.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ message: "Menu item not found." });
    return res.json({ message: "Menu item deleted." });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
