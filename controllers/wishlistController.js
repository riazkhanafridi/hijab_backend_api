import Wishlist from "../models/Wishlist.js";
import Product from "../models/Product.js";
import SuccessMessage from "../utils/SuccessMessage.js";
import ErrorHandler from "../utils/errorHandler.js";
import AsyncWrapper from "../utils/AsyncWrapper.js";
import { getCache, setCache, deleteCache, clearCacheByPrefix } from "../utils/cache.Utils.js";
import { productDTO } from "../services/Dtos.js";

export const getWishlist = AsyncWrapper(async (req, res, next) => {



 
  if (cached) {
    return SuccessMessage(res, "Wishlist fetched from cache", { wishlist: cached });
  }

  const wishlistItems = await Wishlist.findAll()
  

  const transformedWishlist = wishlistItems.map((item) => ({
    wishlistId: item.wishlistId,
    product: item.Product ? productDTO(item.Product) : null,
    addedAt: item.createdAt,
  }));

  setCache(cacheKey, transformedWishlist);
  return SuccessMessage(res, "Wishlist fetched successfully", { wishlist: transformedWishlist });
});

export const addToWishlist = AsyncWrapper(async (req, res, next) => {

  const { productId } = req.body;

  if (!productId) {
    return next(new ErrorHandler("Product ID is required", 400));
  }

  // Verify product exists
  const product = await Product.findByPk(productId);
  if (!product) {
    return next(new ErrorHandler("Product not found", 404));
  }

  // Check if already in wishlist
  const existing = await Wishlist.findOne({ where: {  productId } });
  if (existing) {
    return next(new ErrorHandler("Product already in wishlist", 409));
  }

  const wishlistItem = await Wishlist.create({
  
    productId,
  });



  const result = {
    wishlistId: wishlistItem.wishlistId,
    product: productDTO(product),
    addedAt: wishlistItem.createdAt,
  };

  return SuccessMessage(res, "Product added to wishlist", result, 201);
});

export const removeFromWishlist = AsyncWrapper(async (req, res, next) => {

  const { wishlistId } = req.params;

  const wishlistItem = await Wishlist.findOne({
    where: { wishlistId },
  });

  if (!wishlistItem) {
    return next(new ErrorHandler("Wishlist item not found", 404));
  }

  await wishlistItem.destroy();



  return SuccessMessage(res, "Product removed from wishlist");
});

export const checkInWishlist = AsyncWrapper(async (req, res, next) => {

  const { productId } = req.params;

  const wishlistItem = await Wishlist.findOne({
    where: {  productId },
  });

  return SuccessMessage(res, "Wishlist check completed", {
    inWishlist: !!wishlistItem,
    wishlistId: wishlistItem?.wishlistId || null,
  });
});


