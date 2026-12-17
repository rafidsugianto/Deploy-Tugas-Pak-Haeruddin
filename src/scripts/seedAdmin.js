require("dotenv").config();
const bcrypt = require("bcryptjs");
const { User } = require("../models/app");
const db = require("../config/database");

async function seedAdmin() {
  const username = process.env.ADMIN_SEED_USERNAME || "admin";
  const password = process.env.ADMIN_SEED_PASSWORD;
  if (!password || password.length < 12) {
    throw new Error("Atur ADMIN_SEED_PASSWORD (minimal 12 karakter) sebelum menjalankan seed.");
  }

  try {
    console.log("Membuat hash password admin...");
    const hash = await bcrypt.hash(password, 12);

    const existing = await User.findOne({
      where: { username },
      paranoid: false,
    });

    if (existing) {
      console.log("Admin sudah ada, tidak dibuat ulang.");
    } else {
      await User.create({
        username,
        password: hash,
        role: "Admin",
      });
      console.log("Admin berhasil dibuat.");
    }
  } finally {
    await db.close();
  }
}

seedAdmin().catch((error) => {
  console.error("Seed admin gagal:", error.message);
  process.exitCode = 1;
});