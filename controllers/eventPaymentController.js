
const Razorpay = require("razorpay");
const crypto = require("crypto");

const EventEnquiry = require("../models/EventEnquiry");
const EventPayment = require("../models/EventPayment");

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// CUSTOMER: GET EVENT PAYMENT DETAILS USING SECURE TOKEN
const getEventPaymentDetails = async (req, res) => {
  try {
    const { token } = req.params;

    if (!token || !/^[0-9a-f]{64}$/i.test(token)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment link",
      });
    }

    const enquiry = await EventEnquiry.findOne({
      paymentToken: token,
    }).select("+paymentToken");

    if (!enquiry) {
      return res.status(404).json({
        success: false,
        message: "Invalid or expired payment link",
      });
    }

    if (enquiry.status === "cancelled") {
      return res.status(400).json({
        success: false,
        message: "This event enquiry has been cancelled",
      });
    }

    return res.status(200).json({
      success: true,
      event: {
        name: enquiry.name,
        eventType: enquiry.eventType,
        eventDate: enquiry.eventDate,
        eventTime: enquiry.eventTime,
        guests: enquiry.guests,
        bookingAmount: enquiry.bookingAmount,
        paymentStatus: enquiry.paymentStatus,
        paymentMethod: enquiry.paymentMethod,
      },
    });
  } catch (error) {
    console.error("Get Event Payment Details Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch event payment details",
    });
  }
};

// CUSTOMER: CREATE EVENT PAYMENT ORDER
const createEventPaymentOrder = async (req, res) => {
  try {
    const { token } = req.body;

    if (!token || !/^[0-9a-f]{64}$/i.test(token)) {
      return res.status(400).json({
        success: false,
        message: "Valid payment token is required",
      });
    }

    const enquiry = await EventEnquiry.findOne({
      paymentToken: token,
    }).select("+paymentToken");

    if (!enquiry) {
      return res.status(404).json({
        success: false,
        message: "Invalid or expired payment link",
      });
    }

    if (enquiry.status === "cancelled") {
      return res.status(400).json({
        success: false,
        message: "This event enquiry has been cancelled",
      });
    }

    if (enquiry.paymentStatus === "paid") {
      return res.status(400).json({
        success: false,
        message: "Payment is already completed",
      });
    }

    if (!enquiry.bookingAmount || enquiry.bookingAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Booking amount has not been set by admin",
      });
    }

    const amount = Math.round(enquiry.bookingAmount * 100);

    if (!Number.isSafeInteger(amount) || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking amount",
      });
    }

    const razorpayOrder = await razorpay.orders.create({
      amount,
      currency: "INR",
      receipt: `event_${enquiry._id}`,
      notes: {
        enquiryId: enquiry._id.toString(),
        customerName: enquiry.name,
      },
    });

    const eventPayment = await EventPayment.create({
      eventEnquiry: enquiry._id,
      razorpayOrderId: razorpayOrder.id,
      amount,
      currency: "INR",
      status: "created",
      customer: {
        name: enquiry.name,
        email: enquiry.email,
        phone: enquiry.phone,
      },
      paymentMethod: "razorpay",
    });

    return res.status(201).json({
      success: true,
      message: "Event payment order created successfully",
      key: process.env.RAZORPAY_KEY_ID,
      order: {
        id: razorpayOrder.id,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
      },
      customer: {
        name: enquiry.name,
        email: enquiry.email,
        phone: enquiry.phone,
      },
      paymentId: eventPayment._id,
    });
  } catch (error) {
    console.error("Create Event Payment Order Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create event payment order",
    });
  }
};

// CUSTOMER: SELECT PAY AT CAFE
const selectPayAtCafe = async (req, res) => {
  try {
    const { token } = req.body;

    if (!token || !/^[0-9a-f]{64}$/i.test(token)) {
      return res.status(400).json({
        success: false,
        message: "Valid payment token is required",
      });
    }

    const enquiry = await EventEnquiry.findOne({
      paymentToken: token,
    }).select("+paymentToken");

    if (!enquiry) {
      return res.status(404).json({
        success: false,
        message: "Invalid or expired payment link",
      });
    }

    if (enquiry.status === "cancelled") {
      return res.status(400).json({
        success: false,
        message: "This event enquiry has been cancelled",
      });
    }

    if (enquiry.paymentStatus === "paid") {
      return res.status(400).json({
        success: false,
        message: "Payment is already completed",
      });
    }

    if (!enquiry.bookingAmount || enquiry.bookingAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Booking amount has not been set by admin",
      });
    }

    enquiry.paymentMethod = "pay_at_cafe";
    enquiry.paymentStatus = "pending";
    enquiry.paymentUpdatedAt = new Date();

    await enquiry.save();

    return res.status(200).json({
      success: true,
      message: "Pay at Cafe selected successfully",
      payment: {
        paymentMethod: enquiry.paymentMethod,
        paymentStatus: enquiry.paymentStatus,
        bookingAmount: enquiry.bookingAmount,
      },
    });
  } catch (error) {
    console.error("Select Pay At Cafe Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to select Pay at Cafe",
    });
  }
};


// CUSTOMER: VERIFY EVENT PAYMENT
const verifyEventPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment verification details are required",
      });
    }

    const eventPayment = await EventPayment.findOne({
      razorpayOrderId: razorpay_order_id,
    });

    if (!eventPayment) {
      return res.status(404).json({
        success: false,
        message: "Event payment record not found",
      });
    }

    if (eventPayment.status === "paid") {
      if (eventPayment.razorpayPaymentId === razorpay_payment_id) {
        return res.status(200).json({
          success: true,
          message: "Payment already verified",
        });
      }

      return res.status(409).json({
        success: false,
        message: "Another payment has already been recorded",
      });
    }

    const generatedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const signatureBuffer = Buffer.from(generatedSignature);
    const receivedBuffer = Buffer.from(razorpay_signature);

    if (
      signatureBuffer.length !== receivedBuffer.length ||
      !crypto.timingSafeEqual(signatureBuffer, receivedBuffer)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment signature",
      });
    }

    const razorpayPayment = await razorpay.payments.fetch(
      razorpay_payment_id
    );

    if (
      razorpayPayment.order_id !== razorpay_order_id ||
      razorpayPayment.amount !== eventPayment.amount ||
      razorpayPayment.currency !== eventPayment.currency ||
      razorpayPayment.status !== "captured"
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment could not be verified as captured",
      });
    }

    const enquiry = await EventEnquiry.findById(
      eventPayment.eventEnquiry
    );

    if (!enquiry) {
      return res.status(404).json({
        success: false,
        message: "Event enquiry not found",
      });
    }

    if (enquiry.status === "cancelled") {
      return res.status(400).json({
        success: false,
        message: "This event enquiry has been cancelled",
      });
    }

    if (enquiry.paymentStatus === "paid") {
      return res.status(409).json({
        success: false,
        message: "Another payment has already been recorded",
      });
    }

    eventPayment.razorpayPaymentId = razorpay_payment_id;
    eventPayment.status = "paid";
    eventPayment.paymentMethod = razorpayPayment.method || "razorpay";
    eventPayment.paidAt = new Date();

    await eventPayment.save();

    enquiry.paymentMethod = "razorpay";
    enquiry.paymentStatus = "paid";
    enquiry.razorpayOrderId = razorpay_order_id;
    enquiry.razorpayPaymentId = razorpay_payment_id;
    enquiry.paymentUpdatedAt = new Date();

    await enquiry.save();

    return res.status(200).json({
      success: true,
      message: "Event payment verified successfully",
      payment: {
        paymentId: razorpay_payment_id,
        amount: eventPayment.amount,
        currency: eventPayment.currency,
        status: eventPayment.status,
      },
    });
  } catch (error) {
    console.error("Verify Event Payment Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to verify event payment",
    });
  }
};


// ADMIN: MARK PAY AT CAFE PAYMENT AS PAID
const markEventPaymentAsPaid = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Valid event enquiry ID is required",
      });
    }

    const enquiry = await EventEnquiry.findById(id);

    if (!enquiry) {
      return res.status(404).json({
        success: false,
        message: "Event enquiry not found",
      });
    }

    if (enquiry.status === "cancelled") {
      return res.status(400).json({
        success: false,
        message: "Cancelled enquiry cannot be marked as paid",
      });
    }

    if (enquiry.paymentStatus === "paid") {
      return res.status(400).json({
        success: false,
        message: "Payment is already marked as paid",
      });
    }

    if (enquiry.paymentMethod !== "pay_at_cafe") {
      return res.status(400).json({
        success: false,
        message: "This enquiry is not using Pay at Cafe",
      });
    }

    enquiry.paymentStatus = "paid";
    enquiry.paymentUpdatedAt = new Date();

    await enquiry.save();

    return res.status(200).json({
      success: true,
      message: "Cafe payment marked as paid successfully",
      payment: {
        paymentMethod: enquiry.paymentMethod,
        paymentStatus: enquiry.paymentStatus,
        bookingAmount: enquiry.bookingAmount,
        paymentUpdatedAt: enquiry.paymentUpdatedAt,
      },
    });
  } catch (error) {
    console.error("Mark Event Payment As Paid Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update event payment status",
    });
  }
};


module.exports = {
  getEventPaymentDetails,
  createEventPaymentOrder,
  selectPayAtCafe,
  markEventPaymentAsPaid,
  verifyEventPayment,
};
