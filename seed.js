require("dotenv").config();

const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const Admin = require("./models/Admin");

async function seedAdmin() {
  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;
  if (!username || !password || password === "change-this-before-first-login") {
    throw new Error("Set a non-default ADMIN_USERNAME and ADMIN_PASSWORD in backend/.env first.");
  }
  if (password.length < 12) {
    throw new Error("ADMIN_PASSWORD must be at least 12 characters.");
  }

  await mongoose.connect(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/food-center");
  const passwordHash = await bcrypt.hash(password, 12);
  await Admin.findOneAndUpdate(
    { username },
    { username, passwordHash },
    { upsert: true, new: true, runValidators: true },
  );
  console.log(`Admin account ready for "${username}".`);
  await mongoose.disconnect();
}

seedAdmin().catch(async (error) => {
  console.error("Could not create admin account:", error.message);
  await mongoose.disconnect();
  process.exitCode = 1;
});
