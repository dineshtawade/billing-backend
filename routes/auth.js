const bcrypt = require("bcryptjs");
const express = require("express");
const jwt = require("jsonwebtoken");
const Admin = require("../models/Admin");
const requireAdmin = require("../middleware/requireAdmin");

const router = express.Router();
const sessionDurationMs = 30 * 24 * 60 * 60 * 1000;
const isCrossOriginHttps = process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);
const cookieOptions = {
  httpOnly: true,
  sameSite: isCrossOriginHttps ? "none" : "lax",
  secure: isCrossOriginHttps,
  maxAge: sessionDurationMs,
  path: "/",
};

router.post("/login", async (req, res, next) => {
  try {
    const { username, password } = req.body;
    if (typeof username !== "string" || typeof password !== "string" || !username || !password) {
      return res.status(400).json({ message: "Enter your username and password." });
    }

    const admin = await Admin.findOne({ username: username.trim() });
    if (!admin || !(await bcrypt.compare(password, admin.passwordHash))) {
      return res.status(401).json({ message: "Incorrect username or password." });
    }

    const token = jwt.sign({ sub: admin.id }, process.env.JWT_SECRET, { expiresIn: "30d" });
    res.cookie("adminToken", token, cookieOptions);
    return res.json({ admin: { username: admin.username }, token });
  } catch (error) {
    return next(error);
  }
});

router.get("/me", requireAdmin, async (req, res, next) => {
  try {
    const admin = await Admin.findById(req.adminId).select("username");
    if (!admin) return res.status(401).json({ message: "Admin account not found." });
    return res.json({ admin: { username: admin.username } });
  } catch (error) {
    return next(error);
  }
});

router.post("/logout", (_req, res) => {
  res.clearCookie("adminToken", { ...cookieOptions, maxAge: undefined });
  res.json({ message: "Signed out." });
});

router.post("/change-password", requireAdmin, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (typeof currentPassword !== "string" || typeof newPassword !== "string" || !currentPassword || !newPassword) {
      return res.status(400).json({ message: "Enter your current password and a new password." });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ message: "New password must be at least 8 characters." });
    }
    if (newPassword.length > 128) {
      return res.status(400).json({ message: "New password must be 128 characters or fewer." });
    }
    if (newPassword === currentPassword) {
      return res.status(400).json({ message: "New password must be different from your current password." });
    }

    const admin = await Admin.findById(req.adminId);
    if (!admin) {
      return res.status(401).json({ message: "Admin account not found." });
    }
    const matches = await bcrypt.compare(currentPassword, admin.passwordHash);
    if (!matches) {
      return res.status(401).json({ message: "Current password is incorrect." });
    }

    admin.passwordHash = await bcrypt.hash(newPassword, 12);
    await admin.save();

    const token = jwt.sign({ sub: admin.id }, process.env.JWT_SECRET, { expiresIn: "30d" });
    res.cookie("adminToken", token, cookieOptions);
    return res.json({ message: "Password updated successfully.", token });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
