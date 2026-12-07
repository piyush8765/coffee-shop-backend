
const mongoose = require("mongoose");

const eventEnquirySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
    },

    eventType: {
      type: String,
      required: true,
      enum: [
        "Birthday Party",
        "Corporate Event",
        "Private Party",
        "Community Meetup",
        "Other",
      ],
    },

    eventDate: {
      type: Date,
      required: true,
    },

    eventTime: {
      type: String,
      required: true,
    },

    guests: {
      type: Number,
      required: true,
      min: 1,
    },

    message: {
      type: String,
      trim: true,
      default: "",
    },

    // Event Booking Payment Details
    bookingAmount: {
      type: Number,
      default: null,
      min: 1,
    },

    paymentMethod: {
      type: String,
      enum: ["razorpay", "pay_at_cafe", null],
      default: null,
    },

    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed"],
      default: "pending",
    },

    razorpayOrderId: {
      type: String,
      default: "",
    },

    razorpayPaymentId: {
      type: String,
      default: "",
    },

    paymentUpdatedAt: {
      type: Date,
      default: null,
    },

    // Secure Customer Payment Link Token
    paymentToken: {
      type: String,
      default: null,
      select: false,
    },

    status: {
      type: String,
      enum: ["pending", "contacted", "confirmed", "cancelled"],
      default: "pending",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("EventEnquiry", eventEnquirySchema);
