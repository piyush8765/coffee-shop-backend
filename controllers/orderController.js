
const mongoose = require("mongoose");
const Order = require("../models/Order");
const Product = require("../models/Product");

// CREATE NEW ORDER + AUTOMATIC STOCK MANAGEMENT
const createOrder = async (req, res) => {
  let session;

  try {
    const {
      customer,
      orderType,
      deliveryAddress,
      items,
    } = req.body;

    // Customer validation
    if (!customer?.name || !customer?.phone) {
      return res.status(400).json({
        success: false,
        message: "Customer name and phone are required",
      });
    }

    if (!/^[6-9]\d{9}$/.test(customer.phone)) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid 10-digit mobile number",
      });
    }

    // Order type validation
    if (!["delivery", "pickup"].includes(orderType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order type",
      });
    }

    // Delivery address validation
    if (
      orderType === "delivery" &&
      (
        !deliveryAddress?.address ||
        !deliveryAddress?.city ||
        !/^\d{6}$/.test(deliveryAddress?.pincode || "")
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Complete delivery address is required",
      });
    }

    // Cart validation
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Your cart is empty",
      });
    }

    // Validate and combine duplicate products
    const productQuantities = new Map();

    for (const item of items) {
      if (
        !item.productId ||
        !mongoose.Types.ObjectId.isValid(item.productId) ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid product or quantity",
        });
      }

      const productId = item.productId.toString();

      const existingQuantity =
        productQuantities.get(productId) || 0;

      productQuantities.set(
        productId,
        existingQuantity + item.quantity
      );
    }

    // Start MongoDB transaction
    session = await mongoose.startSession();

    let createdOrder;

    await session.withTransaction(async () => {
      const orderItems = [];
      let totalAmount = 0;

      // Check and update stock for every product
      for (const [productId, quantity] of productQuantities) {
        const product = await Product.findById(productId)
          .session(session);

        if (!product) {
          const error = new Error("Product not found");
          error.statusCode = 404;
          throw error;
        }

        if (!product.isAvailable || product.stock < quantity) {
          const error = new Error(
            `${product.name} is unavailable or has insufficient stock. Available stock: ${product.stock}`
          );

          error.statusCode = 400;
          throw error;
        }

        // Decrease stock
        product.stock -= quantity;

        // Mark unavailable when stock reaches zero
        if (product.stock === 0) {
          product.isAvailable = false;
        }

        await product.save({ session });

        // Prepare order item using database values
        orderItems.push({
          product: product._id,
          name: product.name,
          image: product.image,
          price: product.price,
          quantity,
        });

        totalAmount += product.price * quantity;
      }

      // Create order inside the same transaction
      const orders = await Order.create(
        [
          {
            customer: {
              name: customer.name.trim(),
              phone: customer.phone,
              email: customer.email || "",
            },
            orderType,
            deliveryAddress:
              orderType === "delivery" ? deliveryAddress : {},
            items: orderItems,
            totalAmount,
          },
        ],
        { session }
      );

      createdOrder = orders[0];
    });

    return res.status(201).json({
      success: true,
      message: "Order placed successfully and stock updated",
      order: createdOrder,
    });

  } catch (error) {
    console.error("Create Order Error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.statusCode
          ? error.message
          : "Unable to create order",
    });

  } finally {
    if (session) {
      await session.endSession();
    }
  }
};


// CUSTOMER: GET MY ORDERS
const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({
      "customer.email": req.user.email,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


// ADMIN: GET ALL ORDERS
const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


// ADMIN: UPDATE ORDER STATUS
const updateOrderStatus = async (req, res) => {
  try {
    const allowedStatuses = [
      "pending",
      "confirmed",
      "preparing",
      "ready",
      "completed",
      "cancelled",
    ];

    const { orderStatus } = req.body;

    if (!allowedStatuses.includes(orderStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status",
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    order.orderStatus = orderStatus;
    await order.save();

    res.status(200).json({
      success: true,
      message: "Order status updated successfully",
      order,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


// ADMIN: UPDATE PAYMENT STATUS
const updatePaymentStatus = async (req, res) => {
  try {
    const allowedStatuses = ["pending", "paid", "failed"];
    const { paymentStatus } = req.body;

    if (!allowedStatuses.includes(paymentStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment status",
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    order.paymentStatus = paymentStatus;
    await order.save();

    res.status(200).json({
      success: true,
      message: "Payment status updated successfully",
      order,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


module.exports = {
  createOrder,
  getMyOrders,
  getAllOrders,
  updateOrderStatus,
  updatePaymentStatus,
};
