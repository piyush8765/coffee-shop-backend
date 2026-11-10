
const express = require("express");
const router = express.Router();

const {
  addReview,
  getProductReviews,
  getMyReviews,
  deleteMyReview,
} = require("../controllers/reviewController");

const { protect } = require("../middleware/authMiddleware");

// Submit Review (Login Required)
router.post("/", protect, addReview);

// Get Logged-in Customer's Reviews
router.get("/my-reviews", protect, getMyReviews);

// Delete Logged-in Customer's Own Review
router.delete("/my-reviews/:id", protect, deleteMyReview);

// Get Approved Reviews for a Product (Public)
router.get("/:productId", getProductReviews);

module.exports = router;
