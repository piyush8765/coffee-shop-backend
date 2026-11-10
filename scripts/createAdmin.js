
require("dotenv").config();

const mongoose = require("mongoose");
const User = require("../models/User");

const createAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const { ADMIN_EMAIL } = process.env;

    if (!ADMIN_EMAIL) {
      throw new Error("ADMIN_EMAIL is missing in .env");
    }

    const email = ADMIN_EMAIL.toLowerCase().trim();

    // Find existing account
    const user = await User.findOne({ email });

    if (!user) {
      console.log("User not found. Check ADMIN_EMAIL in .env");
      return;
    }

    if (user.role === "admin") {
      console.log("This account is already an Admin.");
      return;
    }

    // Promote existing customer to Admin
    user.role = "admin";
    await user.save();

    console.log("Existing account promoted to Admin successfully!");
    console.log("Admin Email:", user.email);
  } catch (error) {
    console.error("Admin creation failed:", error.message);
  } finally {
    await mongoose.disconnect();
  }
};

createAdmin();
