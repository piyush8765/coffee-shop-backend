
const express = require("express");
const router = express.Router();

const {
  getDashboardStats,
  getAllProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  getAllReviews,
  updateReviewStatus,
  deleteReview,
} = require("../controllers/adminController");

const {
  getAllOrders,
  updateOrderStatus,
  updatePaymentStatus,
} = require("../controllers/orderController");

const { protect } = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/adminMiddleware");

// All Admin APIs Protected
router.use(protect, adminOnly);

// Dashboard Statistics
router.get("/stats", getDashboardStats);

// Product Management
router.get("/products", getAllProducts);
router.post("/products", createProduct);
router.put("/products/:id", updateProduct);
router.delete("/products/:id", deleteProduct);

// Order Management
router.get("/orders", getAllOrders);
router.put("/orders/:id/status", updateOrderStatus);
router.put("/orders/:id/payment", updatePaymentStatus);

// Review Management
router.get("/reviews", getAllReviews);
router.put("/reviews/:id/status", updateReviewStatus);
router.delete("/reviews/:id", deleteReview);

module.exports = router;
