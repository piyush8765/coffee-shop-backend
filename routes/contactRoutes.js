
const express = require("express");
const router = express.Router();

const {
  createContactEnquiry,
  getAllContactEnquiries,
  updateContactEnquiryStatus,
  deleteContactEnquiry,
} = require("../controllers/contactController");

const { protect } = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/adminMiddleware");

// Customer: Submit Contact Enquiry
router.post("/", createContactEnquiry);

// Admin: Get All Contact Enquiries
router.get("/", protect, adminOnly, getAllContactEnquiries);

// Admin: Update Contact Enquiry Status
router.patch(
  "/:id/status",
  protect,
  adminOnly,
  updateContactEnquiryStatus
);

// Admin: Delete Contact Enquiry
router.delete(
  "/:id",
  protect,
  adminOnly,
  deleteContactEnquiry
);

module.exports = router;
