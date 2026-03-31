import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import SuccessMessage from "../utils/SuccessMessage.js";
import ErrorHandler from "../utils/errorHandler.js";
import AsyncWrapper from "../utils/AsyncWrapper.js";
import { Op } from "sequelize";
import { getCache, setCache, deleteCache, clearCacheByPrefix } from "../utils/cache.Utils.js";
import { productDTO } from "../services/Dtos.js";

export const getCart = AsyncWrapper(async (req, res, next) => {
  const cacheKey = `cart`;

  const cached = getCache(cacheKey);
  if (cached) {
    return SuccessMessage(res, "Cart retrieved from cache", { cart: cached });
  }


  let cart = await Cart.findOne();

  if (!cart) {
    cart = await Cart.create({
      items: [],
      totalItems: 0,
      subtotal: 0,
    });
  }

  setCache(cacheKey, cart);

  return SuccessMessage(res, "Cart retrieved successfully", { cart });
});



export const addToCart = AsyncWrapper(async (req, res, next) => {
  const { productId, quantity, size, color } = req.body;

  if (!productId) return next(new ErrorHandler("Product ID is required", 400));
  if (!quantity || quantity < 1)
    return next(new ErrorHandler("Valid quantity is required", 400));

  const product = await Product.findByPk(productId);
  if (!product) return next(new ErrorHandler("Product not found", 404));
  if (product.stock < quantity)
    return next(new ErrorHandler("Insufficient stock available", 400));

  let cart = await Cart.findOne();
  if (!cart) {
    cart = await Cart.create({ items: [], totalItems: 0, subtotal: 0 });
  }

  let items = Array.isArray(cart.items) ? cart.items : [];
  if (typeof items === "string") {
    try { items = JSON.parse(items); } catch { items = []; }
  }

  const normalize = (value) => (value ? String(value).trim().toLowerCase() : "");

  const existingItemIndex = items.findIndex(
    (item) =>
      String(item.productId) === String(productId) &&
      normalize(item.size) === normalize(size) &&
      normalize(item.color) === normalize(color)
  );

  const productImages = product.images ? JSON.parse(product.images) : [];

  if (existingItemIndex > -1) {
    items[existingItemIndex].quantity += Number(quantity);
  } else {
    items.push({
      productId,
      name: product.name,
      price: Number(product.price),
      quantity: Number(quantity),
      size: size || null,
      color: color || null,
      image: productImages[0] || null,
    });
  }

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  cart.items = items;
  cart.totalItems = totalItems;
  cart.subtotal = Number(subtotal.toFixed(2));

  await cart.save();
  setCache("cart", cart);

  return SuccessMessage(res, "Item added to cart", { cart }, 201);
});

export const removeFromCart = AsyncWrapper(async (req, res, next) => {
  const { productId } = req.params;
  const { size, color } = req.query;

  let cart = await Cart.findOne();
  if (!cart) return next(new ErrorHandler("Cart not found", 404));

  let items = Array.isArray(cart.items) ? cart.items : [];
  if (typeof items === "string") {
    try { items = JSON.parse(items); } catch { items = []; }
  }

  const normalize = (value) => (value ? String(value).trim().toLowerCase() : "");

  const itemIndex = items.findIndex(
    (item) =>
      String(item.productId) === String(productId) &&
      normalize(item.size) === normalize(size) &&
      normalize(item.color) === normalize(color)
  );

  if (itemIndex === -1)
    return next(new ErrorHandler("Item not found in cart", 404));

  items.splice(itemIndex, 1);

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  cart.items = items;
  cart.totalItems = totalItems;
  cart.subtotal = Number(subtotal.toFixed(2));

  await cart.save();
  setCache("cart", cart);

  return SuccessMessage(res, "Item removed from cart", { cart });
});



export const getCartSummary = AsyncWrapper(async (req, res, next) => {



  let cart = await Cart.findOne();

  
  if (!cart) {
    return SuccessMessage(res, "Cart is empty", {
      summary: {
        subtotal: 0,
        tax: 0,
        shippingCost: 0,
        total: 0,
        itemCount: 0,
      },
    });
  }

  // ✅ Ensure safe values
  const subtotal = parseFloat(cart.subtotal) || 0;
  const totalItems = cart.totalItems || 0;

  // ✅ Calculations (same as your logic)
  const shippingCost = subtotal > 0 ? 50 : 0;
  const tax = parseFloat((subtotal * 0.05).toFixed(2));
  const total = parseFloat((subtotal + tax + shippingCost).toFixed(2));

  return SuccessMessage(res, "Cart summary fetched successfully", {
    summary: {
      subtotal,
      tax,
      shippingCost,
      total,
      itemCount: totalItems,
    },
  });
});