
const mongoose = require("mongoose");

const eventPaymentSchema = new mongoose.Schema(
  {
    eventEnquiry: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "EventEnquiry",
      required: true,
    },

    razorpayOrderId: {
      type: String,
      required: true,
      unique: true,
    },

    razorpayPaymentId: {
      type: String,
      default: "",
    },

    amount: {
      type: Number,
      required: true,
      min: 1,
    },

    currency: {
      type: String,
      default: "INR",
    },

    status: {
      type: String,
      enum: ["created", "paid", "failed"],
      default: "created",
    },

    customer: {
      name: {
        type: String,
        required: true,
      },
      email: {
        type: String,
        default: "",
      },
      phone: {
        type: String,
        required: true,
      },
    },

    failureReason: {
      type: String,
      default: "",
    },

    paymentMethod: {
      type: String,
      default: "",
    },

    paidAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const EventPayment = mongoose.model(
  "EventPayment",
  eventPaymentSchema
);

module.exports = EventPayment;
