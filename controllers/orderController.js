import Order from "../models/Order.js";
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import User from "../models/User.js";
import SuccessMessage from "../utils/SuccessMessage.js";
import ErrorHandler from "../utils/errorHandler.js";
import AsyncWrapper from "../utils/AsyncWrapper.js";
import { ORDER_STATUS } from "../config/constants.js";
import { fn, col, literal, Op } from "sequelize";
import { getCache, setCache, deleteCache, clearCacheByPrefix } from "../utils/cache.Utils.js";
import { orderWithItemsDTO } from "../services/Dtos.js";

// Helper function to generate unique order number
const generateOrderNumber = () => {
  const timestamp = Date.now().toString().slice(-6);
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `ORD-${new Date().getFullYear()}-${timestamp}-${random}`;
};

// ---------------- CREATE ORDER (No Auth / No User ID Required) ----------------
export const createOrder = AsyncWrapper(async (req, res, next) => {
  const { shippingAddress, postalCode, city, country, phone, email, paymentMethod, notes } = req.body;

  // Validate required fields
  if (!shippingAddress || !postalCode || !city || !country || !phone || !email) {
    return next(new ErrorHandler("All shipping details including email are required", 400));
  }

  // Fetch cart (assuming a single cart for simplicity, no userId)
  let cart = await Cart.findOne();
  if (!cart || !cart.items) {
    return next(new ErrorHandler("Cart is empty", 400));
  }

  // Parse cart items
  let cartItems = [];
  try {
    if (Array.isArray(cart.items)) {
      cartItems = cart.items;
    } else if (typeof cart.items === "string") {
      cartItems = JSON.parse(cart.items);
    } else if (cart.items && typeof cart.items === "object") {
      cartItems = Object.values(cart.items);
    }
  } catch {
    return next(new ErrorHandler("Invalid cart data format", 400));
  }

  cartItems = Array.isArray(cartItems) ? cartItems.filter(i => i && i.productId) : [];

  if (cartItems.length === 0) {
    return next(new ErrorHandler("Cart is empty or contains invalid items", 400));
  }

  // Check stock
  for (const item of cartItems) {
    const product = await Product.findByPk(parseInt(item.productId));
    if (!product) return next(new ErrorHandler(`Product not found with ID ${item.productId}`, 404));
    if (product.stock < item.quantity) {
      return next(new ErrorHandler(`Insufficient stock for ${product.name}. Available: ${product.stock}`, 400));
    }
  }

  // Calculate totals
  const subtotal = Number(cart.subtotal) || 0;
  const tax = +(subtotal * 0.05).toFixed(2);
  const shippingCost = subtotal > 0 ? 50 : 0;
  const totalAmount = +(subtotal + tax + shippingCost).toFixed(2);

  // Create order
  const order = await Order.create({
    orderNumber: generateOrderNumber(),
    items: cartItems,
    shippingAddress,
    postalCode,
    city,
    country,
    phone,
    email,
    subtotal,
    tax,
    shippingCost,
    totalAmount,
    paymentMethod,
    status: ORDER_STATUS.pending,
    notes,
  });

  // Reduce stock
  for (const item of cartItems) {
    await Product.update(
      { stock: literal(`stock - ${item.quantity}`) },
      { where: { productId: item.productId } }
    );
  }

  // Clear cart
  cart.items = Array.isArray(cart.items) ? [] : JSON.stringify([]);
  cart.totalItems = 0;
  cart.subtotal = 0;
  await cart.save();

  // Invalidate caches
  clearCacheByPrefix("orders");
  clearCacheByPrefix("order:id");
  clearCacheByPrefix("cart");

  return SuccessMessage(res, "Order created successfully", { order }, 201);
});

// ---------------- GET ORDER BY ID (Admin/User Auth Needed) ----------------
export const getOrderById = AsyncWrapper(async (req, res, next) => {
  const { orderId } = req.params;
  const user = req.user; // optional admin check

  const cacheKey = `order:id:${orderId}`;
  const cached = getCache(cacheKey);
  if (cached) {
    if (user && cached.userId !== user.userId && user.role !== "ADMIN") {
      return next(new ErrorHandler("Unauthorized to view this order", 403));
    }
    return SuccessMessage(res, "Order retrieved from cache", { order: cached });
  }

  const order = await Order.findByPk(orderId);
  if (!order) return next(new ErrorHandler("Order not found", 404));

  if (user && order.userId !== user.userId && user.role !== "ADMIN") {
    return next(new ErrorHandler("Unauthorized to view this order", 403));
  }

  const dto = orderWithItemsDTO(order, {});
  setCache(cacheKey, dto);
  return SuccessMessage(res, "Order retrieved successfully", { order: dto });
});

// ---------------- GET USER ORDERS (Admin/User Auth Needed) ----------------
export const getUserOrders = AsyncWrapper(async (req, res, next) => {
  const user = req.user; // required
  const { page = 1, limit = 10, status } = req.query;

  if (!user) return next(new ErrorHandler("Authentication required", 401));

  const offset = (page - 1) * limit;
  const where = { userId: user.userId };

  if (status) {
    const statusArray = Array.isArray(status) ? status : status.split(",");
    where.status = { [Op.in]: statusArray.map(s => s.toUpperCase()) };
  }

  const { count, rows } = await Order.findAndCountAll({
    where,
    limit: parseInt(limit),
    offset: parseInt(offset),
    order: [["createdAt", "DESC"]],
  });

  return SuccessMessage(res, "Orders fetched successfully", {
    orders: rows.map(o => orderWithItemsDTO(o, {})),
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / limit),
    },
  });
});

// ---------------- GET ALL ORDERS (Admin Only) ----------------
export const getAllOrders = AsyncWrapper(async (req, res, next) => {
  const { page = 1, limit = 10, status, search } = req.query;

  const offset = (page - 1) * limit;
  const where = {};

  if (status) {
    const statusArray = Array.isArray(status) ? status : status.split(",");
    where.status = { [Op.in]: statusArray.map(s => s.toUpperCase()) };
  }

  if (search) {
    where[Op.or] = [
      { orderNumber: { [Op.like]: `%${search}%` } },
      { email: { [Op.like]: `%${search}%` } },
    ];
  }

  const { count, rows } = await Order.findAndCountAll({
    where,
    include: [
      { model: User, attributes: ["userId", "firstName", "lastName", "email"] },
    ],
    limit: parseInt(limit),
    offset: parseInt(offset),
    order: [["createdAt", "DESC"]],
  });

  return SuccessMessage(res, "All orders fetched successfully", {
    orders: rows.map(o => orderWithItemsDTO(o, {})),
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / limit),
    },
  });
});

// ---------------- UPDATE ORDER STATUS (Admin Only) ----------------
export const updateOrderStatus = AsyncWrapper(async (req, res, next) => {
  const { orderId } = req.params;
  const { status, trackingNumber } = req.body;

  if (!status) return next(new ErrorHandler("Status is required", 400));

  const order = await Order.findByPk(orderId);
  if (!order) return next(new ErrorHandler("Order not found", 404));

  order.status = status.toUpperCase();
  if (trackingNumber) order.trackingNumber = trackingNumber;

  await order.save();

  deleteCache(`order:id:${orderId}`);
  clearCacheByPrefix("orders");

  return SuccessMessage(res, "Order status updated successfully", { order });
});

// ---------------- CANCEL ORDER (User/Admin Auth Needed) ----------------
export const cancelOrder = AsyncWrapper(async (req, res, next) => {
  const { orderId } = req.params;
  const { cancelReason, reason } = req.body;
  const user = req.user;

  const order = await Order.findByPk(orderId);
  if (!order) return next(new ErrorHandler("Order not found", 404));

  if (user && order.userId !== user.userId && user.role !== "ADMIN") {
    return next(new ErrorHandler("Unauthorized to cancel this order", 403));
  }

  if ([ORDER_STATUS.shipped, ORDER_STATUS.delivered].includes(order.status)) {
    return next(new ErrorHandler("Cannot cancel a shipped or delivered order", 400));
  }

  order.status = ORDER_STATUS.cancelled;
  order.cancelReason = cancelReason || reason || null;

  // Restore stock
  const items = Array.isArray(order.items) ? order.items : JSON.parse(order.items || "[]");
  for (const item of items) {
    if (item && item.productId) {
      await Product.update(
        { stock: literal(`stock + ${item.quantity}`) },
        { where: { productId: item.productId } }
      );
    }
  }

  await order.save();

  deleteCache(`order:id:${orderId}`);
  clearCacheByPrefix("orders");

  return SuccessMessage(res, "Order cancelled successfully", { order });
});

// ---------------- GET ORDER STATS (Admin Only) ----------------
export const getOrderStats = AsyncWrapper(async (req, res, next) => {
  const cacheKey = "orders:stats";
  const cached = getCache(cacheKey);
  if (cached) return SuccessMessage(res, "Order stats fetched from cache", { statsData: cached });

  const statsData = {
    totalOrders: await Order.count(),
    pendingOrders: await Order.count({ where: { status: ORDER_STATUS.pending } }),
    processingOrders: await Order.count({ where: { status: ORDER_STATUS.processing } }),
    shippedOrders: await Order.count({ where: { status: ORDER_STATUS.shipped } }),
    deliveredOrders: await Order.count({ where: { status: ORDER_STATUS.delivered } }),
    cancelledOrders: await Order.count({ where: { status: ORDER_STATUS.cancelled } }),
    totalRevenue: await Order.sum("totalAmount") || 0,
  };

  setCache(cacheKey, statsData);

  return SuccessMessage(res, "Order stats fetched successfully", { statsData });
});