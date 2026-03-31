import Review from "../models/Review.js";
import Product from "../models/Product.js";
import User from "../models/User.js";
import SuccessMessage from "../utils/SuccessMessage.js";
import ErrorHandler from "../utils/errorHandler.js";
import AsyncWrapper from "../utils/AsyncWrapper.js";
import { REVIEW_STATUS } from "../config/constants.js";
import { Op, fn, col, literal } from "sequelize";
import { getCache, setCache, deleteCache, clearCacheByPrefix } from "../utils/cache.Utils.js";

// Helper to calculate and update product rating
const updateProductRating = async (productId) => {
  const reviews = await Review.findAll({
    where: { productId, status: REVIEW_STATUS.approved },
    attributes: ["rating"],
    raw: true,
  });

  if (reviews.length > 0) {
    const avgRating =
      reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;
    await Product.update(
      {
        rating: parseFloat(avgRating.toFixed(1)),
        reviewCount: reviews.length,
      },
      { where: { productId } }
    );
  }
};

export const addReview = AsyncWrapper(async (req, res, next) => {
  const { productId, rating, title, comment, orderId } = req.body;


  if (!productId) return next(new ErrorHandler("Product ID is required", 400));
  if (!rating || rating < 1 || rating > 5) {
    return next(new ErrorHandler("Rating must be between 1 and 5", 400));
  }
  if (!title || title.length < 2) {
    return next(new ErrorHandler("Review title is required", 400));
  }
  if (!comment || comment.length < 10) {
    return next(
      new ErrorHandler("Review comment must be at least 10 characters", 400)
    );
  }

  const product = await Product.findByPk(productId);
  if (!product) return next(new ErrorHandler("Product not found", 404));

  // Check if user already reviewed this product
  const existing = await Review.findOne({ where: { productId } });
  if (existing) {
    return next(
      new ErrorHandler("You have already reviewed this product", 409)
    );
  }

  const review = await Review.create({
    productId,

    orderId: orderId || null,
    rating: parseInt(rating),
    title,
    comment,
    status: REVIEW_STATUS.pending,
  });

  // invalidate review caches
  clearCacheByPrefix("reviews");
  deleteCache(`reviews:product:${productId}`);

  return SuccessMessage(res, "Review submitted for approval", { review }, 201);
});

export const getProductReviews = AsyncWrapper(async (req, res, next) => {
  const { productId } = req.params;
  const { page = 1, limit = 10, status = REVIEW_STATUS.approved } = req.query;

  const cacheKey = `reviews:product:${productId}:${page}:${limit}:${status}`;
  const cached = getCache(cacheKey);
  if (cached) {
    return SuccessMessage(res, "Product reviews fetched from cache", cached);
  }

  const product = await Product.findByPk(productId);
  if (!product) return next(new ErrorHandler("Product not found", 404));

  const offset = (page - 1) * limit;
  const where = { productId };

  if (status) {
    where.status = status.toUpperCase();
  }

  const { count, rows } = await Review.findAndCountAll({
    where,
    include: [
      {
        model: User,
        attributes: ["userId", "firstName", "lastName"],
      },
    ],
    limit: parseInt(limit),
    offset: parseInt(offset),
    order: [["createdAt", "DESC"]],
  });

  const totalPages = Math.ceil(count / limit);

  const result = {
    reviews: rows,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages,
    },
    productRating: product.rating,
    reviewCount: product.reviewCount,
  };

  setCache(cacheKey, result);
  return SuccessMessage(res, "Product reviews fetched successfully", result);
});

export const getPendingReviews = AsyncWrapper(async (req, res, next) => {
  const { page = 1, limit = 10 } = req.query;

  const cacheKey = `reviews:pending:${page}:${limit}`;
  const cached = getCache(cacheKey);
  if (cached) {
    return SuccessMessage(res, "Pending reviews fetched from cache", cached);
  }

  const offset = (page - 1) * limit;

  const { count, rows } = await Review.findAndCountAll({
    where: { status: REVIEW_STATUS.pending },
    include: [
      {
        model: Product,
        attributes: ["productId", "name"],
      },
      {
        model: User,
        attributes: ["userId", "firstName", "lastName", "email"],
      },
    ],
    limit: parseInt(limit),
    offset: parseInt(offset),
    order: [["createdAt", "ASC"]],
  });

  const totalPages = Math.ceil(count / limit);

  const result = {
    reviews: rows,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages,
    },
  };

  setCache(cacheKey, result);
  return SuccessMessage(res, "Pending reviews fetched successfully", result);
});

export const approveReview = AsyncWrapper(async (req, res, next) => {
  const { reviewId } = req.params;

  const review = await Review.findByPk(reviewId);
  if (!review) return next(new ErrorHandler("Review not found", 404));

  review.status = REVIEW_STATUS.approved;
  await review.save();

  // Update product rating
  await updateProductRating(review.productId);

  // invalidate review caches
  clearCacheByPrefix("reviews");
  deleteCache(`reviews:product:${review.productId}`);

  return SuccessMessage(res, "Review approved successfully", { review });
});

export const rejectReview = AsyncWrapper(async (req, res, next) => {
  const { reviewId } = req.params;

  const review = await Review.findByPk(reviewId);
  if (!review) return next(new ErrorHandler("Review not found", 404));

  review.status = REVIEW_STATUS.rejected;
  await review.save();

  // invalidate review caches
  clearCacheByPrefix("reviews");

  return SuccessMessage(res, "Review rejected successfully", { review });
});

export const deleteReview = AsyncWrapper(async (req, res, next) => {
  const { reviewId } = req.params;
  const userId = req.user.userId;

  const review = await Review.findByPk(reviewId);
  if (!review) return next(new ErrorHandler("Review not found", 404));

  // Check authorization
  if (review.userId !== userId && req.user.role !== "ADMIN") {
    return next(new ErrorHandler("Unauthorized to delete this review", 403));
  }

  const productId = review.productId;
  await review.destroy();

  // Update product rating
  await updateProductRating(productId);

  // invalidate review caches
  clearCacheByPrefix("reviews");
  deleteCache(`reviews:product:${productId}`);

  return SuccessMessage(res, "Review deleted successfully");
});

export const markReviewHelpful = AsyncWrapper(async (req, res, next) => {
  const { reviewId } = req.params;
  const { helpful } = req.body;

  const review = await Review.findByPk(reviewId);
  if (!review) return next(new ErrorHandler("Review not found", 404));

  if (helpful === true) {
    review.helpful += 1;
  } else if (helpful === false) {
    review.unhelpful += 1;
  } else {
    return next(new ErrorHandler("Helpful parameter must be boolean", 400));
  }

  await review.save();

  return SuccessMessage(res, "Review helpfulness updated", { review });
});

export const getReviewStats = AsyncWrapper(async (req, res, next) => {
  const cacheKey = "reviews:stats";
  const cached = getCache(cacheKey);
  if (cached) return SuccessMessage(res, "Review stats fetched from cache", { statsData: cached });

  const stats = await Review.findAll({
    attributes: [
      [fn("COUNT", col("reviewId")), "totalReviews"],
      [
        fn(
          "SUM",
          literal(`CASE WHEN status = '${REVIEW_STATUS.approved}' THEN 1 ELSE 0 END`)
        ),
        "approvedReviews",
      ],
      [
        fn(
          "SUM",
          literal(`CASE WHEN status = '${REVIEW_STATUS.pending}' THEN 1 ELSE 0 END`)
        ),
        "pendingReviews",
      ],
      [
        fn(
          "SUM",
          literal(`CASE WHEN status = '${REVIEW_STATUS.rejected}' THEN 1 ELSE 0 END`)
        ),
        "rejectedReviews",
      ],
      [fn("AVG", col("rating")), "averageRating"],
    ],
    raw: true,
  });

  const statsData = stats[0] || {
    totalReviews: 0,
    approvedReviews: 0,
    pendingReviews: 0,
    rejectedReviews: 0,
    averageRating: 0,
  };

  setCache(cacheKey, statsData);
  return SuccessMessage(res, "Review stats fetched successfully", { statsData });
});

export const updateReview = AsyncWrapper(async (req, res, next) => {
  const { reviewId } = req.params;
  const { rating, title, comment } = req.body;
 

  const review = await Review.findByPk(reviewId);
  if (!review) return next(new ErrorHandler("Review not found", 404));


  if (rating && (rating < 1 || rating > 5)) {
    return next(new ErrorHandler("Rating must be between 1 and 5", 400));
  }

  if (rating) review.rating = parseInt(rating);
  if (title) review.title = title;
  if (comment) review.comment = comment;

  // Reset status to pending if content changed
  if (rating || comment) {
    review.status = REVIEW_STATUS.pending;
  }

  await review.save();

  // invalidate review caches
  clearCacheByPrefix("reviews");
  deleteCache(`reviews:product:${review.productId}`);

  return SuccessMessage(res, "Review updated successfully", { review });
});