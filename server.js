require("dotenv").config();

const cookieParser = require("cookie-parser");
const cors = require("cors");
const express = require("express");
const rateLimit = require("express-rate-limit");
const helmet = require("helmet");
const mongoose = require("mongoose");
const authRoutes = require("./routes/auth");
const menuRoutes = require("./routes/menu");
const orderRoutes = require("./routes/orders");
const settingsRoutes = require("./routes/settings");

const app = express();
const port = Number(process.env.PORT) || 5000;

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET must be set in the backend environment.");
}

app.set("trust proxy", 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(
  cors({
    origin: true,
    credentials: true,
  }),
);
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

let connectionPromise = null;
function connectDatabase() {
  if (mongoose.connection.readyState === 1) {
    return Promise.resolve();
  }
  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/food-center")
      .catch((error) => {
        connectionPromise = null;
        throw error;
      });
  }
  return connectionPromise;
}

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use(async (_req, _res, next) => {
  try {
    await connectDatabase();
    return next();
  } catch (error) {
    return next(error);
  }
});
app.use(
  "/api/auth/login",
  rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false }),
);
app.use("/api/auth", authRoutes);
app.use("/api/menu", menuRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/settings", settingsRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  if (err.status) {
    return res.status(err.status).json({ message: err.message });
  }
  if (err.name === "CastError") {
    return res.status(400).json({ message: "The requested record ID is invalid." });
  }
  if (err.name === "ValidationError") {
    return res.status(400).json({ message: err.message });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: "That record already exists." });
  }
  return res.status(500).json({ message: "Something went wrong. Please try again." });
});

if (require.main === module) {
  connectDatabase()
    .then(() => {
      app.listen(port, () => console.log(`Food Center API listening on port ${port}`));
    })
    .catch((error) => {
      console.error("Could not connect to MongoDB:", error.message);
      process.exit(1);
    });
}

module.exports = app;
