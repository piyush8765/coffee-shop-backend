
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const bcrypt = require("bcryptjs");
const User = require("./models/User");

const connectDB = require("./config/db");

const productRoutes = require("./routes/productRoutes");
const orderRoutes = require("./routes/orderRoutes");
const userRoutes = require("./routes/userRoutes");
const adminRoutes = require("./routes/adminRoutes");
const razorpayRoutes = require("./routes/razorpayRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const eventEnquiryRoutes = require("./routes/eventEnquiryRoutes");
const eventPaymentRoutes = require("./routes/eventPaymentRoutes");
const contactRoutes = require("./routes/contactRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Test API
app.get("/", (req, res) => {
  res.send("Coffee Shop API is running!");
});

// API Routes
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/users", userRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/razorpay", razorpayRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/event-enquiries", eventEnquiryRoutes);
app.use("/api/event-payments", eventPaymentRoutes);
app.use("/api/contact", contactRoutes);

// Admin Account Synchronization
const ensureAdminAccount = async () => {
  const email = process.env.ADMIN_EMAIL?.toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME || "Admin";

  if (!email || !password) {
    throw new Error(
      "ADMIN_EMAIL or ADMIN_PASSWORD is missing in environment variables"
    );
  }

  let admin = await User.findOne({ email });

  const hashedPassword = await bcrypt.hash(password, 10);

  if (!admin) {
    await User.create({
      name,
      email,
      password: hashedPassword,
      role: "admin",
    });

    console.log("Admin account created successfully");
    return;
  }

  admin.role = "admin";

  const passwordMatches = await bcrypt.compare(
    password,
    admin.password
  );

  if (!passwordMatches) {
    admin.password = hashedPassword;
  }

  await admin.save();

  console.log("Admin account synchronized successfully");
};

// Start Server
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();

  // Create or synchronize admin after database connection
  await ensureAdminAccount();

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer().catch((error) => {
  console.error("Server startup failed:", error.message);
  process.exit(1);
});
