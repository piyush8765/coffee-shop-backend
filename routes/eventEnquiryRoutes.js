
const express = require("express");
const router = express.Router();

const {
  createEventEnquiry,
  getAllEventEnquiries,
  updateEventEnquiryStatus,
  deleteEventEnquiry,
} = require("../controllers/eventEnquiryController");

const { protect } = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/adminMiddleware");

// Customer: Submit Event Enquiry
router.post("/", createEventEnquiry);

// Admin: Get All Event Enquiries
router.get("/", protect, adminOnly, getAllEventEnquiries);

// Admin: Update Event Enquiry Status
router.patch(
  "/:id/status",
  protect,
  adminOnly,
  updateEventEnquiryStatus
);

// Admin: Delete Event Enquiry
router.delete(
  "/:id",
  protect,
  adminOnly,
  deleteEventEnquiry
);

module.exports = router;
