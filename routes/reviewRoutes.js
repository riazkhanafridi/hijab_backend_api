import express from "express";
import { USER_ROLES } from "../config/constants.js";
import auth from "../middlewares/Auth.js";
import roleAuthorization from "../middlewares/roleAuthorization.js";
import {
  addReview,
  approveReview,
  deleteReview,
  getProductReviews,
  getPendingReviews,
  getReviewStats,
  markReviewHelpful,
  rejectReview,
  updateReview,
} from "../controllers/reviewController.js";
import validateBody from "../middlewares/Validator.js";
import {
  addReviewSchema,
  updateReviewSchema,
  markHelpfulSchema,
} from "../validations/index.js";

const router = express.Router();

// Public routes
router.get("/product/:productId", getProductReviews);

// User routes - require authentication
router.post(
  "/",
  [ validateBody(addReviewSchema)],
  addReview
);

router.patch(
  "/:reviewId",
  
  updateReview
);

router.delete("/:reviewId", auth, deleteReview);

router.post(
  "/:reviewId/helpful",
  [ validateBody(markHelpfulSchema)],
  markReviewHelpful
);

// Admin routes
router.get(
  "/pending",
  [auth, roleAuthorization([USER_ROLES.admin])],
  getPendingReviews
);

router.patch(
  "/:reviewId/approve",
  [auth, roleAuthorization([USER_ROLES.admin])],
  approveReview
);

router.patch(
  "/:reviewId/reject",
  [auth, roleAuthorization([USER_ROLES.admin])],
  rejectReview
);

router.get(
  "/stats",
  [auth, roleAuthorization([USER_ROLES.admin])],
  getReviewStats
);

export default router;