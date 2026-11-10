
const express = require("express");
const router = express.Router();

const {
  createPaymentOrder,
  verifyPayment,
} = require("../controllers/razorpayController");

router.post("/create-order", createPaymentOrder);
router.post("/verify-payment", verifyPayment);

module.exports = router;
