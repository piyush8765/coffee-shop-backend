
const Razorpay = require("razorpay");
const crypto = require("crypto");
const mongoose = require("mongoose");

const Product = require("../models/Product");
const Order = require("../models/Order");
const Payment = require("../models/Payment");

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// CREATE PAYMENT ORDER
const createPaymentOrder = async (req, res) => {
  try {
    const {
      customer,
      orderType,
      deliveryAddress,
      items,
    } = req.body;

    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Razorpay configuration is missing",
      });
    }

    if (
      !customer?.name?.trim() ||
      !customer?.phone ||
      !/^[6-9]\d{9}$/.test(customer.phone)
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid customer name and phone are required",
      });
    }

    if (!["delivery", "pickup"].includes(orderType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order type",
      });
    }

    if (
      orderType === "delivery" &&
      (!deliveryAddress?.address?.trim() ||
        !deliveryAddress?.city?.trim() ||
        !deliveryAddress?.pincode?.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Complete delivery address is required",
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Cart items are required",
      });
    }

    // Validate and combine duplicate product IDs
    const quantityMap = new Map();

    for (const item of items) {
      if (
        !mongoose.Types.ObjectId.isValid(item.productId) ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid product or quantity",
        });
      }

      const id = item.productId.toString();
      quantityMap.set(
        id,
        (quantityMap.get(id) || 0) + item.quantity
      );
    }

    let orderItems = [];
    let totalAmount = 0;

    // Calculate price using database values
    for (const [productId, quantity] of quantityMap) {
      const product = await Product.findById(productId);

      if (
        !product ||
        !product.isAvailable ||
        product.stock < quantity
      ) {
        return res.status(400).json({
          success: false,
          message: `${product?.name || "Product"} is unavailable or has insufficient stock`,
        });
      }

      orderItems.push({
        productId: product._id,
        quantity,
      });

      totalAmount += product.price * quantity;
    }

    const amountInPaise = Math.round(totalAmount * 100);

    if (!Number.isSafeInteger(amountInPaise) || amountInPaise < 100) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment amount",
      });
    }

    // Create Razorpay order
    const razorpayOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency: "INR",
      receipt: `coffee_${Date.now()}`,
    });

    // Save pending payment in database
    const payment = await Payment.create({
      user: req.user?._id || null,
      razorpayOrderId: razorpayOrder.id,
      amount: amountInPaise,
      currency: "INR",
      status: "created",
      customer: {
        name: customer.name.trim(),
        phone: customer.phone,
        email: customer.email || "",
      },
      orderData: {
        orderType,
        deliveryAddress:
          orderType === "delivery"
            ? {
                address: deliveryAddress.address,
                city: deliveryAddress.city,
                pincode: deliveryAddress.pincode,
              }
            : undefined,
        items: orderItems,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Payment order created successfully",
      keyId: process.env.RAZORPAY_KEY_ID,
      order: razorpayOrder,
      paymentId: payment._id,
    });
  } catch (error) {
    console.error("Razorpay Order Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create payment order",
    });
  }
};

// VERIFY PAYMENT AND CREATE ACTUAL ORDER
const verifyPayment = async (req, res) => {
  let session;

  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !/^[a-f0-9]{64}$/i.test(razorpay_signature || "")
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid payment details are required",
      });
    }

    // Find saved payment
    const paymentRecord = await Payment.findOne({
      razorpayOrderId: razorpay_order_id,
    });

    if (!paymentRecord) {
      return res.status(404).json({
        success: false,
        message: "Payment record not found",
      });
    }

    // Handle repeated verification
    if (paymentRecord.status === "paid") {
      return res.status(200).json({
        success: true,
        message: "Payment was already verified",
        order: paymentRecord.order || null,
      });
    }

    // Verify Razorpay signature
    const generatedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const receivedBuffer = Buffer.from(razorpay_signature, "hex");
    const generatedBuffer = Buffer.from(generatedSignature, "hex");

    if (
      receivedBuffer.length !== generatedBuffer.length ||
      !crypto.timingSafeEqual(generatedBuffer, receivedBuffer)
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment verification failed",
      });
    }

    // Confirm payment details directly with Razorpay
    const razorpayPayment = await razorpay.payments.fetch(
      razorpay_payment_id
    );

    if (
      razorpayPayment.order_id !== razorpay_order_id ||
      razorpayPayment.amount !== paymentRecord.amount ||
      razorpayPayment.currency !== paymentRecord.currency ||
      razorpayPayment.status !== "captured"
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment is not captured or payment details do not match",
      });
    }

    // Create order and decrease stock in one transaction
    session = await mongoose.startSession();

    let createdOrder;

    await session.withTransaction(async () => {
      const currentPayment = await Payment.findById(
        paymentRecord._id
      ).session(session);

      if (!currentPayment) {
        throw new Error("Payment record not found");
      }

      if (currentPayment.status === "paid") {
        createdOrder = currentPayment.order;
        return;
      }

      let orderItems = [];
      let totalAmount = 0;

      for (const item of currentPayment.orderData.items) {
        const product = await Product.findById(
          item.productId
        ).session(session);

        if (
          !product ||
          !product.isAvailable ||
          product.stock < item.quantity
        ) {
          throw new Error(
            `${product?.name || "Product"} is unavailable or has insufficient stock`
          );
        }

        product.stock -= item.quantity;

        if (product.stock === 0) {
          product.isAvailable = false;
        }

        await product.save({ session });

        orderItems.push({
          product: product._id,
          name: product.name,
          image: product.image,
          price: product.price,
          quantity: item.quantity,
        });

        totalAmount += product.price * item.quantity;
      }

      // Confirm amount still matches the saved payment
      if (Math.round(totalAmount * 100) !== currentPayment.amount) {
        throw new Error("Order amount does not match payment amount");
      }

      const orderData = currentPayment.orderData;

      const [newOrder] = await Order.create(
        [
          {
            customer: currentPayment.customer,
            orderType: orderData.orderType,
            deliveryAddress: orderData.deliveryAddress,
            items: orderItems,
            totalAmount,
            paymentMethod: "razorpay",
            paymentStatus: "paid",
            razorpayOrderId: razorpay_order_id,
            razorpayPaymentId: razorpay_payment_id,
          },
        ],
        { session }
      );

      currentPayment.status = "paid";
      currentPayment.razorpayPaymentId = razorpay_payment_id;
      currentPayment.order = newOrder._id;

      await currentPayment.save({ session });

      createdOrder = newOrder;
    });

    return res.status(200).json({
      success: true,
      message: "Payment verified and order placed successfully",
      order: createdOrder,
    });
  } catch (error) {
    console.error("Payment Verification Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Unable to verify payment",
    });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

module.exports = {
  createPaymentOrder,
  verifyPayment,
};
