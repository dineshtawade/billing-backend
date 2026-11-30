const express = require("express");
const BusinessSettings = require("../models/BusinessSettings");
const requireAdmin = require("../middleware/requireAdmin");

const router = express.Router();
router.use(requireAdmin);

async function getOrCreateSettings() {
  return BusinessSettings.findOneAndUpdate(
    { key: "default" },
    { $setOnInsert: { key: "default" } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
}

function invalidInput(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function parseSettings(body) {
  const businessName = typeof body.businessName === "string" ? body.businessName.trim() : "";
  const businessAddress = typeof body.businessAddress === "string" ? body.businessAddress.trim() : "";
  const gstin = typeof body.gstin === "string" ? body.gstin.replace(/\s/g, "").toUpperCase() : "";
  const cgstRate = Number(body.cgstRate);
  const sgstRate = Number(body.sgstRate);
  const gstEnabled = body.gstEnabled === true;
  const gstMode = body.gstMode;

  if (!businessName) throw invalidInput("Business name is required.");
  if (businessAddress.length > 300) throw invalidInput("Business address must be 300 characters or fewer.");
  if (gstin && !/^[0-9A-Z]{15}$/.test(gstin)) {
    throw invalidInput("Enter a valid 15-character GSTIN or leave the field blank.");
  }
  if (
    !Number.isFinite(cgstRate) ||
    !Number.isFinite(sgstRate) ||
    cgstRate < 0 ||
    sgstRate < 0 ||
    cgstRate + sgstRate > 100
  ) {
    throw invalidInput("Enter valid CGST and SGST rates; their combined rate cannot exceed 100%.");
  }
  if (!["inclusive", "exclusive"].includes(gstMode)) {
    throw invalidInput("Choose whether menu prices include GST or add GST at billing.");
  }
  if (gstEnabled && (!gstin || cgstRate + sgstRate <= 0)) {
    throw invalidInput("Add a valid GSTIN and CGST/SGST rates before enabling GST.");
  }

  return { businessName, businessAddress, gstin, gstEnabled, cgstRate, sgstRate, gstMode };
}

router.get("/", async (_req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    return res.json({ settings });
  } catch (error) {
    return next(error);
  }
});

router.patch("/", async (req, res, next) => {
  try {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({ message: "Send valid business settings." });
    }
    const settings = await getOrCreateSettings();
    const values = parseSettings(req.body);
    Object.assign(settings, values);
    await settings.save();
    return res.json({ settings });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
