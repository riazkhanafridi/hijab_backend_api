import express from "express";
import auth from "../middlewares/Auth.js";
import {
  addToCart,

  getCart,
  getCartSummary,
  removeFromCart,

} from "../controllers/cartController.js";
import validateBody from "../middlewares/Validator.js";
import { addToCartSchema } from "../validations/index.js";

const router = express.Router();




router
  .route("/")
  .get(getCart)
  .post(validateBody(addToCartSchema), addToCart);

router.get("/summary", getCartSummary);



router
  .route("/:productId")
 
  .delete(removeFromCart);

export default router;