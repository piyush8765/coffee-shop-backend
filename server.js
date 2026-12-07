const express = require("express");
const cors = require("cors");
require("dotenv").config();
console.log("JWT SECRET LOADED:", !!process.env.JWT_SECRET);
const productRoutes = require("./routes/productRoutes");

const connectDB = require("./config/db");
const orderRoutes = require("./routes/orderRoutes");
const userRoutes = require("./routes/userRoutes");
const adminRoutes = require("./routes/adminRoutes");
const razorpayRoutes = require("./routes/razorpayRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const eventEnquiryRoutes = require("./routes/eventEnquiryRoutes");
const eventPaymentRoutes = require("./routes/eventPaymentRoutes");
const contactRoutes = require("./routes/contactRoutes");
const app = express();

app.use(cors());
app.use(express.json());

// Test API
app.get("/", (req, res) => {
    res.send("Coffee Shop API is running!");
});
// Product Routes
app.use("/api/products", productRoutes);

// Start Server
const PORT = process.env.PORT || 5000;
// Order Routes
app.use("/api/orders", orderRoutes);

app.use("/api/users", userRoutes);

app.use("/api/admin", adminRoutes);

app.use("/api/razorpay", razorpayRoutes);

app.use("/api/reviews", reviewRoutes);

app.use("/api/event-enquiries", eventEnquiryRoutes);

app.use("/api/event-payments", eventPaymentRoutes);

app.use("/api/contact", contactRoutes);

const startServer = async () => {
    await connectDB();

    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
};

startServer();