import express from "express";

import {
  addToWishlist,
  checkInWishlist,

  getWishlist,
  removeFromWishlist,
} from "../controllers/wishlistController.js";
import validateBody from "../middlewares/Validator.js";
import { addToWishlistSchema } from "../validations/index.js";

const router = express.Router();



router
  .route("/")
  .get(getWishlist)
  .post(validateBody(addToWishlistSchema), addToWishlist);



router.get("/check/:productId", checkInWishlist);

router.delete("/:wishlistId", removeFromWishlist);

export default router;