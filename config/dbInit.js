import Cart from "../models/Cart.js";
import Category from "../models/Category.js";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import Review from "../models/Review.js";
import User from "../models/User.js";
import Wishlist from "../models/Wishlist.js";



const dbInit = async () => {
  try {
    // console.log("🕐 Syncing database...");

    // Disable foreign key checks temporarily (safe for development)
    // await User.sequelize.query("SET FOREIGN_KEY_CHECKS = 0");
    await User.sync({ alter: true });
    await Category.sync({ alter: true });
    await Cart.sync({ alter: true });
    await Product.sync({ alter: true });
    await Order.sync({ alter: true });
    await Wishlist.sync({ alter: true });
    await Review.sync({ alter: true });
   
    
   

    // await User.sequelize.query("SET FOREIGN_KEY_CHECKS = 1");

    console.log("✅ All models synced successfully!");
  } catch (err) {
    console.error("❌ Database sync failed:", err);
  }
};

export default dbInit;
