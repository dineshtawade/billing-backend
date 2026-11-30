require("dotenv").config();

const mongoose = require("mongoose");
const MenuItem = require("./models/MenuItem");

const sampleMenu = [
  { name: "Packaged Water", category: "Water bottle", halfLabel: "500 ml bottle", halfPrice: 10, fullLabel: "1 L bottle", fullPrice: 20 },
  { name: "Coca-Cola", category: "Cold drinks", halfLabel: "250 ml bottle", halfPrice: 20, fullLabel: "750 ml bottle", fullPrice: 40 },
  { name: "Thums Up", category: "Cold drinks", halfLabel: "250 ml bottle", halfPrice: 20, fullLabel: "750 ml bottle", fullPrice: 40 },
  { name: "Sprite", category: "Cold drinks", halfLabel: "250 ml bottle", halfPrice: 20, fullLabel: "750 ml bottle", fullPrice: 40 },
  { name: "Limca", category: "Cold drinks", halfLabel: "250 ml bottle", halfPrice: 20, fullLabel: "750 ml bottle", fullPrice: 40 },
  { name: "Maaza", category: "Juice", halfLabel: "250 ml bottle", halfPrice: 20, fullLabel: "600 ml bottle", fullPrice: 40 },
  { name: "Masala Chai", category: "Tea & coffee", halfLabel: "Small cup", halfPrice: 15, fullLabel: "Large cup", fullPrice: 25 },
  { name: "Cold Coffee", category: "Tea & coffee", halfLabel: "Regular", halfPrice: 70, fullLabel: "Large", fullPrice: 110 },
  { name: "Veg Sandwich", category: "Snacks", halfLabel: "Regular", halfPrice: 50, fullLabel: "Grilled", fullPrice: 80 },
  { name: "Veg Burger", category: "Snacks", halfLabel: "Single", halfPrice: 60, fullLabel: "Double", fullPrice: 100 },
  { name: "French Fries", category: "Snacks", halfLabel: "Regular", halfPrice: 60, fullLabel: "Large", fullPrice: 100 },
  { name: "Paneer Roll", category: "Snacks", halfLabel: "Regular", halfPrice: 90, fullLabel: "Large", fullPrice: 150 },
  { name: "Veg Momos", category: "Snacks", halfLabel: "6 pieces", halfPrice: 90, fullLabel: "10 pieces", fullPrice: 140 },
  { name: "Masala Dosa", category: "South Indian", halfLabel: "Regular", halfPrice: 80, fullLabel: "Large", fullPrice: 120 },
  { name: "Idli Sambar", category: "South Indian", halfLabel: "2 pieces", halfPrice: 50, fullLabel: "4 pieces", fullPrice: 85 },
  { name: "Veg Fried Rice", category: "Indo-Chinese", halfLabel: "Half plate", halfPrice: 100, fullLabel: "Full plate", fullPrice: 160 },
  { name: "Paneer Butter Masala", category: "Main course", halfLabel: "Half plate", halfPrice: 140, fullLabel: "Full plate", fullPrice: 240 },
  { name: "Dal Tadka", category: "Main course", halfLabel: "Half plate", halfPrice: 100, fullLabel: "Full plate", fullPrice: 170 },
  { name: "Butter Naan", category: "Breads", halfLabel: "1 piece", halfPrice: 35, fullLabel: "2 pieces", fullPrice: 65 },
  { name: "Gulab Jamun", category: "Desserts", halfLabel: "2 pieces", halfPrice: 40, fullLabel: "4 pieces", fullPrice: 75 },
];

async function seedMenu() {
  await mongoose.connect(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/food-center");

  let inserted = 0;
  for (const item of sampleMenu) {
    const exists = await MenuItem.exists({
      name: { $regex: `^${item.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" },
      category: item.category,
    });
    if (exists) continue;

    await MenuItem.create({
      ...item,
      discountPercent: 0,
      available: false,
      isSample: true,
    });
    inserted += 1;
  }

  console.log(`Added ${inserted} sample menu items. All sample items are inactive until you review their prices.`);
  await mongoose.disconnect();
}

seedMenu().catch(async (error) => {
  console.error("Could not seed sample menu:", error.message);
  await mongoose.disconnect();
  process.exitCode = 1;
});
