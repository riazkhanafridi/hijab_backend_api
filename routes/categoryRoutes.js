import express from "express";
import {  USER_ROLES } from "../config/constants.js";
// import { upload } from "../services/multerService.js";
import auth from "../middlewares/Auth.js";
import roleAuthorization from "../middlewares/roleAuthorization.js";
import {
  addCategory,
  deleteCategory,
  getAllCategories,
  getCategoryItems,
  getCategoryOptions,
  getCategoryStats,
  updateCategory,
} from "../controllers/categoryController.js";
import { addUpdateCategorySchema } from "../validations/index.js";
import validateBody, { fileValidator } from "../middlewares/Validator.js";

import{upload}  from "../middlewares/upload.js";

const router = express.Router();

router.route("/options").get(auth, getCategoryOptions);

router
  .route("/stats")
  .get(auth, roleAuthorization([USER_ROLES.admin]), getCategoryStats);

router
  .route("/")
  .get( getAllCategories)
  .post(
    [
      auth,
      roleAuthorization([USER_ROLES.admin]),
      upload.single("image"),
      fileValidator,
      validateBody(addUpdateCategorySchema),
    ],
    addCategory
  );

router
  .route("/:categoryId")
  .get( getCategoryItems)
  .patch(
    [
      auth,
      roleAuthorization([USER_ROLES.admin]), 
        upload.single("image"),
    ],
    updateCategory
  )
  .delete([auth, roleAuthorization([USER_ROLES.admin])], deleteCategory);

export default router;
