import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { existsSync } from "fs";
import AsyncWrapper from "../utils/AsyncWrapper.js";
import ErrorHandler from "../utils/errorHandler.js";

// Import all route modules
import CategoryRoutes from "./categoryRoutes.js";
import ProductRoutes from "./productRoutes.js";
import WishlistRoutes from "./wishlistRoutes.js";
import CartRoutes from "./cartRoutes.js";
import OrderRoutes from "./orderRoutes.js";
import ReviewRoutes from "./reviewRoutes.js";
import userRoutes from "./userRoutes.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();


router.get("/health", (req, res) => {
  return res.status(200).json({ 
    message: "Server is up and running",
    timestamp: new Date().toISOString(),
    status: "✅ Abaya Store API is online"
  });
});

router.use("/users",userRoutes); 
router.use("/categories", CategoryRoutes);
router.use("/products", ProductRoutes);
router.use("/wishlist", WishlistRoutes);
router.use("/cart", CartRoutes);
router.use("/orders", OrderRoutes);
router.use("/reviews", ReviewRoutes);


router.get(
  "/file/:folderName/:fileName",
  AsyncWrapper(async (req, res, next) => {
    const { fileName, folderName } = req.params;

    // Validate file name
    if (!fileName) {
      return next(new ErrorHandler("File name is required", 400));
    }

    // Validate folder name
    if (!folderName) {
      return next(new ErrorHandler("Folder name is required", 400));
    }

    // Construct file path
    const filePath = path.join(
      __dirname,
      `../uploads/${folderName}/${fileName}`
    );

    console.log(`[FILE SERVER] Attempting to serve: ${filePath}`);

    // Check if file exists
    if (!existsSync(filePath)) {
      console.log(`[FILE SERVER] File not found: ${filePath}`);
      return next(
        new ErrorHandler(
          `File not found: ${fileName}`,
          404
        )
      );
    }

    // Serve the file
    console.log(`[FILE SERVER] Serving file: ${filePath}`);
    res.sendFile(filePath);
  })
);


router.get(
  "/file-info/:publicId",
  AsyncWrapper(async (req, res, next) => {
    const { publicId } = req.params;

    if (!publicId) {
      return next(new ErrorHandler("Public ID is required", 400));
    }


    return res.status(200).json({
      message: "File info endpoint",
      publicId: publicId,
      note: "Implement Cloudinary API call here if needed"
    });
  })
);


router.use((req, res, next) => {
  const error = new ErrorHandler(
    `Route ${req.originalUrl} not found`,
    404
  );
  next(error);
});

export default router;

