import express from "express";
import { USER_ROLES } from "../config/constants.js";
import auth from "../middlewares/Auth.js";
import roleAuthorization from "../middlewares/roleAuthorization.js";
import {
  cancelOrder,
  createOrder,
  getAllOrders,
  getOrderById,
  getOrderStats,
  getUserOrders,
  updateOrderStatus,
} from "../controllers/orderController.js";
import validateBody from "../middlewares/Validator.js";
import {
  cancelOrderSchema,
  createOrderSchema,
  updateOrderStatusSchema,
} from "../validations/index.js";

const router = express.Router();

// User routes - require authentication
router.post(
  "/",
  [ validateBody(createOrderSchema)],
  createOrder
);

router.get("/my-orders", auth, getUserOrders);

// Admin routes - must be before /:orderId
router.get(
  "/stats",
  [auth, roleAuthorization([USER_ROLES.admin])],
  getOrderStats
);

router.get("/:orderId", auth, getOrderById);

router.patch(
  "/:orderId/cancel",
  [ validateBody(cancelOrderSchema)],
  cancelOrder
);

// Admin routes
router.get(
  "/",
  [auth, roleAuthorization([USER_ROLES.admin])],
  getAllOrders
);

router.patch(
  "/:orderId/status",
  [
    auth,
    roleAuthorization([USER_ROLES.admin]),
    validateBody(updateOrderStatusSchema),
  ],
  updateOrderStatus
);

export default router;