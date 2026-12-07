
const express = require("express");
const router = express.Router();

const {
  getEventPaymentDetails,
  createEventPaymentOrder,
  selectPayAtCafe,
  markEventPaymentAsPaid,
  verifyEventPayment,
} = require("../controllers/eventPaymentController");

const { protect } = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/adminMiddleware");

// CUSTOMER: Get event payment details using secure token
router.get("/:token", getEventPaymentDetails);

// CUSTOMER: Create Razorpay payment order
router.post("/create-order", createEventPaymentOrder);

// CUSTOMER: Verify Razorpay payment
router.post("/verify-payment", verifyEventPayment);

// CUSTOMER: Select Pay at Cafe
router.post("/pay-at-cafe", selectPayAtCafe);

// ADMIN: Mark Pay at Cafe payment as paid
router.patch(
  "/admin/:id/mark-paid",
  protect,
  adminOnly,
  markEventPaymentAsPaid
);

module.exports = router;
