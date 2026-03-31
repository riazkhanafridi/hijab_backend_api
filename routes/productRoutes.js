import express from "express";
import { USER_ROLES } from "../config/constants.js";
import auth from "../middlewares/Auth.js";
import roleAuthorization from "../middlewares/roleAuthorization.js";
import {
  addProduct,
  deleteProduct,
  getAllProducts,
  getProductById,
  getProductStats,
  searchProducts,
  updateProduct,
} from "../controllers/productController.js";
import { addUpdateProductSchema } from "../validations/index.js";
import validateBody, { fileValidator } from "../middlewares/Validator.js";
import { upload } from "../middlewares/upload.js";

const router = express.Router();

// Public routes
router.get("/search", searchProducts);
router.get("/:productId", getProductById);

// Admin routes
router
  .route("/")
  .get( getAllProducts)
  .post(
    [
      auth,
      roleAuthorization([USER_ROLES.admin]),
      upload.array("images", 5),
      fileValidator,
      validateBody(addUpdateProductSchema),
    ],
    addProduct
  );

router
  .route("/:productId")
  .patch(
    [
      auth,
      roleAuthorization([USER_ROLES.admin]),
      upload.array("images", 5),
    ],
    updateProduct
  )
  .delete(
    [auth, roleAuthorization([USER_ROLES.admin])],
    deleteProduct
  );

router
  .route("/stats")
  .get(
    auth,
    roleAuthorization([USER_ROLES.admin]),
    getProductStats
  );

export default router;