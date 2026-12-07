
const EventEnquiry = require("../models/EventEnquiry");
const crypto = require("crypto");

// CUSTOMER: CREATE EVENT ENQUIRY
const createEventEnquiry = async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      eventType,
      eventDate,
      eventTime,
      guests,
      message,
    } = req.body;

    // Required field validation
    if (
      !name?.trim() ||
      !email?.trim() ||
      !phone?.trim() ||
      !eventType ||
      !eventDate ||
      !eventTime ||
      !guests
    ) {
      return res.status(400).json({
        success: false,
        message: "Please fill all required fields",
      });
    }

    // Name validation
    if (name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: "Name must contain at least 2 characters",
      });
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid email address",
      });
    }

    // Phone validation
    if (!/^[6-9]\d{9}$/.test(phone.trim())) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid 10-digit mobile number",
      });
    }

    // Guests validation
    if (
      !Number.isInteger(Number(guests)) ||
      Number(guests) < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid number of guests",
      });
    }

    // Event date validation
    const selectedDate = new Date(eventDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (
      Number.isNaN(selectedDate.getTime()) ||
      selectedDate < today
    ) {
      return res.status(400).json({
        success: false,
        message: "Event date cannot be in the past",
      });
    }

    // Generate secure payment token
    const paymentToken = crypto.randomBytes(32).toString("hex");

    // Save enquiry in MongoDB
    const enquiry = await EventEnquiry.create({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      eventType,
      eventDate: selectedDate,
      eventTime,
      guests: Number(guests),
      message: message?.trim() || "",
      paymentToken,
    });

    // Hide token from enquiry object
    const enquiryResponse = enquiry.toObject();
    delete enquiryResponse.paymentToken;

    return res.status(201).json({
      success: true,
      message: "Event enquiry submitted successfully",
      enquiry: enquiryResponse,
      paymentToken,
    });
  } catch (error) {
    console.error("Create Event Enquiry Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to submit event enquiry",
    });
  }
};

// ADMIN: GET ALL EVENT ENQUIRIES
const getAllEventEnquiries = async (req, res) => {
  try {
    const enquiries = await EventEnquiry.find()
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      totalEnquiries: enquiries.length,
      enquiries,
    });
  } catch (error) {
    console.error("Get Event Enquiries Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch event enquiries",
    });
  }
};

// ADMIN: UPDATE EVENT ENQUIRY STATUS
const updateEventEnquiryStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const allowedStatuses = [
      "pending",
      "contacted",
      "confirmed",
      "cancelled",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event enquiry status",
      });
    }

    const enquiry = await EventEnquiry.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    );

    if (!enquiry) {
      return res.status(404).json({
        success: false,
        message: "Event enquiry not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Event enquiry status updated successfully",
      enquiry,
    });
  } catch (error) {
    console.error("Update Event Enquiry Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update event enquiry status",
    });
  }
};

// ADMIN: SET EVENT BOOKING AMOUNT
const setEventBookingAmount = async (req, res) => {
  try {
    const { bookingAmount } = req.body;

    const amount = Number(bookingAmount);

    if (
      bookingAmount === undefined ||
      bookingAmount === null ||
      bookingAmount === "" ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !Number.isSafeInteger(Math.round(amount * 100))
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid booking amount",
      });
    }

    const enquiry = await EventEnquiry.findById(req.params.id);

    if (!enquiry) {
      return res.status(404).json({
        success: false,
        message: "Event enquiry not found",
      });
    }

    // Prevent amount changes after successful payment
    if (enquiry.paymentStatus === "paid") {
      return res.status(400).json({
        success: false,
        message: "Booking amount cannot be changed after payment",
      });
    }

    enquiry.bookingAmount = amount;
    enquiry.paymentStatus = "pending";
    enquiry.paymentMethod = null;

    await enquiry.save();

    return res.status(200).json({
      success: true,
      message: "Event booking amount updated successfully",
      enquiry,
    });
  } catch (error) {
    console.error("Set Event Booking Amount Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to set event booking amount",
    });
  }
};

// ADMIN: DELETE EVENT ENQUIRY
const deleteEventEnquiry = async (req, res) => {
  try {
    const enquiry = await EventEnquiry.findByIdAndDelete(
      req.params.id
    );

    if (!enquiry) {
      return res.status(404).json({
        success: false,
        message: "Event enquiry not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Event enquiry deleted successfully",
    });
  } catch (error) {
    console.error("Delete Event Enquiry Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete event enquiry",
    });
  }
};

module.exports = {
  createEventEnquiry,
  getAllEventEnquiries,
  updateEventEnquiryStatus,
  setEventBookingAmount,
  deleteEventEnquiry,
};
