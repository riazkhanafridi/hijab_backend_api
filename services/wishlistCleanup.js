import cron from "node-cron";
import Wishlist from "../models/Wishlist.js";
import { Op } from "sequelize";

/**
 * Initialize wishlist cleanup job
 * Removes wishlist items that are older than 7 days
 * Runs daily at 2:00 AM
 */
export const initWishlistCleanup = () => {
  // Schedule cleanup to run every day at 2:00 AM
  cron.schedule("0 2 * * *", async () => {
    try {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const deletedCount = await Wishlist.destroy({
        where: {
          createdAt: {
            [Op.lt]: sevenDaysAgo,
          },
        },
      });

      console.log(`[Wishlist Cleanup] Removed ${deletedCount} old wishlist items`);
    } catch (error) {
      console.error("[Wishlist Cleanup Error]", error.message);
    }
  });

  console.log("[Wishlist Cleanup] Scheduled to run daily at 2:00 AM");
};
