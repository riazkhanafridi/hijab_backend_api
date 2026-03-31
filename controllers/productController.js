import Product from "../models/Product.js";
import Category from "../models/Category.js";
import Review from "../models/Review.js";
import SuccessMessage from "../utils/SuccessMessage.js";
import ErrorHandler from "../utils/errorHandler.js";
import AsyncWrapper from "../utils/AsyncWrapper.js";
import { deleteFile } from "../utils/fileHandler.js";
import { deleteCache, getCache, setCache, clearCacheByPrefix } from "../utils/cache.Utils.js";
import { productDTO } from "../services/Dtos.js";
import { PRODUCT_STATUS, FOLDERS_NAME } from "../config/constants.js";
import { col, fn, literal, Op, Sequelize } from "sequelize";
import { uploadToCloudinary } from "../utils/cloudinaryUpload.js";
import cloudinary from "../config/cloudinary.js";

export const addProduct = AsyncWrapper(async (req, res, next) => {
  const { name, description, price, stock, categoryId, colors, sizes, status } = req.body;

  if (!name) return next(new ErrorHandler("Product name is required", 400));
  if (!categoryId) return next(new ErrorHandler("Category is required", 400));
  if (!price) return next(new ErrorHandler("Price is required", 400));

  const category = await Category.findByPk(categoryId);
  if (!category) return next(new ErrorHandler("Category not found", 404));

  const formattedName = name.trim().toLowerCase();

  const existing = await Product.findOne({ where: { name: formattedName } });
  if (existing) return next(new ErrorHandler("Product name already exists", 409));

  let images = [];
  let imagePublicIds = [];

  if (req.files && req.files.length > 0) {
    for (const file of req.files) {
      const uploadResult = await uploadToCloudinary(file.buffer, "products");
      images.push(uploadResult.secure_url);
      imagePublicIds.push(uploadResult.public_id);
    }
  }

  const product = await Product.create({
    name: formattedName,
    description,
    price: parseFloat(price),
    stock: parseInt(stock) || 0,
    categoryId,
    colors: colors ? JSON.parse(colors) : [],
    sizes: sizes ? JSON.parse(sizes) : [],
    images,
    imagePublicIds,
    status: status?.toUpperCase() || PRODUCT_STATUS.active,
  });

  // invalidate cache entries related to products and affected category
  clearCacheByPrefix("products");
  clearCacheByPrefix("product:id");
  clearCacheByPrefix(`category:items:${categoryId}`);

  return SuccessMessage(res, "Product added successfully", { product: productDTO(product) });
});

export const getAllProducts = AsyncWrapper(async (req, res, next) => {
  let { page = 1, limit = 10, status, categoryId, search, minPrice, maxPrice, sortBy = "createdAt" } = req.query;
  page = parseInt(page);
  limit = parseInt(limit);
  const cacheKey = `products:list:${page}:${limit}:${status || ""}:${categoryId || ""}:${search || ""}:${minPrice || ""}:${maxPrice || ""}:${sortBy}`;

  const cached = getCache(cacheKey);
  if (cached) {
    return SuccessMessage(res, "Products fetched from cache successfully", cached);
  }

  page = parseInt(page);
  limit = parseInt(limit);
  const offset = (page - 1) * limit;

  const where = {};

  if (status) {
    const statusArray = Array.isArray(status) ? status : status.split(",");
    where.status = { [Op.in]: statusArray.map((s) => s.toUpperCase()) };
  }

  if (categoryId) {
    where.categoryId = categoryId;
  }

  if (search) {
    where.name = { [Op.like]: `%${search}%` };
  }

  if (minPrice || maxPrice) {
    where.price = {};
    if (minPrice) where.price[Op.gte] = parseFloat(minPrice);
    if (maxPrice) where.price[Op.lte] = parseFloat(maxPrice);
  }

  const { count, rows } = await Product.findAndCountAll({
    where,
    include: [
      {
        model: Category,
        attributes: ["categoryId", "name"],
      },
    ],
    limit,
    offset,
    order: [[sortBy, "DESC"]],
  });

  const totalPages = Math.ceil(count / limit);
  const products = rows.map((p) => productDTO(p));
  const result = {
    products,
    pagination: {
      total: count,
      page,
      limit,
      totalPages,
    },
  };

  setCache(cacheKey, result);
  return SuccessMessage(res, "Products fetched successfully", result);
});

export const getProductById = AsyncWrapper(async (req, res, next) => {
  const { productId } = req.params;
  const cacheKey = `product:id:${productId}`;
  const cached = getCache(cacheKey);
  if (cached) {
    return SuccessMessage(res, "Product retrieved from cache successfully", cached);
  }

  const product = await Product.findByPk(productId, {
    include: [
      {
        model: Category,
        attributes: ["categoryId", "name"],
      },
      {
        model: Review,
        where: { status: "APPROVED" },
        attributes: ["reviewId", "rating", "title", "comment", "userId"],
        required: false,
      },
    ],
  });

  if (!product) return next(new ErrorHandler("Product not found", 404));

  const reviews = product.Reviews || [];
  const dto = productDTO(product);
  setCache(cacheKey, { product: dto, reviews });
  return SuccessMessage(res, "Product retrieved successfully", { product: dto, reviews });
});

export const updateProduct = AsyncWrapper(async (req, res, next) => {
  const { productId } = req.params;
  const { name, description, price, stock, categoryId, colors, sizes, status } = req.body;

  const product = await Product.findByPk(productId);
  if (!product) return next(new ErrorHandler("Product not found", 404));

  if (categoryId && categoryId !== product.categoryId) {
    const category = await Category.findByPk(categoryId);
    if (!category) return next(new ErrorHandler("Category not found", 404));
    product.categoryId = categoryId;
  }

  const formattedName = name ? name.trim().toLowerCase() : undefined;
  if (formattedName && formattedName !== product.name) {
    const existing = await Product.findOne({
      where: { name: formattedName, productId: { [Op.ne]: productId } },
    });
    if (existing) return next(new ErrorHandler("Product name already exists", 409));
    product.name = formattedName;
  }

  if (req.files && req.files.length > 0) {
    // Delete old images
    if (product.imagePublicIds && product.imagePublicIds.length > 0) {
      for (const publicId of product.imagePublicIds) {
        await cloudinary.uploader.destroy(publicId);
      }
    }

    let images = [];
    let imagePublicIds = [];
    for (const file of req.files) {
      const uploadResult = await uploadToCloudinary(file.buffer, "products");
      images.push(uploadResult.secure_url);
      imagePublicIds.push(uploadResult.public_id);
    }
    product.images = images;
    product.imagePublicIds = imagePublicIds;
  }

  if (description) product.description = description;
  if (price) product.price = parseFloat(price);
  if (stock) product.stock = parseInt(stock);
  if (colors) product.colors = JSON.parse(colors);
  if (sizes) product.sizes = JSON.parse(sizes);
  if (status) product.status = status.toUpperCase();

  await product.save();
  // invalidate caches for products and categories
  clearCacheByPrefix("products");
  clearCacheByPrefix("product:id");
  clearCacheByPrefix(`category:items:${product.categoryId}`);
  if (categoryId && categoryId !== product.categoryId) {
    clearCacheByPrefix(`category:items:${categoryId}`);
  }

  return SuccessMessage(res, "Product updated successfully", { product: productDTO(product) });
});

export const deleteProduct = AsyncWrapper(async (req, res, next) => {
  const { productId } = req.params;

  const product = await Product.findByPk(productId);
  if (!product) return next(new ErrorHandler("Product not found", 404));

  // Delete images from Cloudinary
  if (product.imagePublicIds && product.imagePublicIds.length > 0) {
    for (const publicId of product.imagePublicIds) {
      await cloudinary.uploader.destroy(publicId);
    }
  }

  await product.destroy();
  clearCacheByPrefix("products");
  clearCacheByPrefix("product:id");
  clearCacheByPrefix(`category:items:${product.categoryId}`);

  return SuccessMessage(res, "Product deleted successfully");
});

export const getProductStats = AsyncWrapper(async (req, res, next) => {
  const cacheKey = "products:stats";
  const cached = getCache(cacheKey);
  if (cached) {
    return SuccessMessage(res, "Product stats fetched from cache successfully", { statsData: cached });
  }

  const stats = await Product.findAll({
    attributes: [
      [fn("COUNT", col("productId")), "totalProducts"],
      [
        fn(
          "SUM",
          literal(`CASE WHEN status = '${PRODUCT_STATUS.active}' THEN 1 ELSE 0 END`)
        ),
        "activeProducts",
      ],
      [
        fn(
          "SUM",
          literal(`CASE WHEN status = '${PRODUCT_STATUS.inactive}' THEN 1 ELSE 0 END`)
        ),
        "inactiveProducts",
      ],
      [fn("SUM", col("stock")), "totalStock"],
      [fn("AVG", col("price")), "averagePrice"],
    ],
    raw: true,
  });

  const statsData = stats[0] || {
    totalProducts: 0,
    activeProducts: 0,
    inactiveProducts: 0,
    totalStock: 0,
    averagePrice: 0,
  };

  setCache(cacheKey, statsData);

  return SuccessMessage(res, "Product stats fetched successfully", { statsData });
});

export const searchProducts = AsyncWrapper(async (req, res, next) => {
  const { query, categoryId, minPrice, maxPrice } = req.query;

  if (!query || query.trim().length < 2) {
    return next(new ErrorHandler("Search query must be at least 2 characters", 400));
  }

  const where = {
    status: PRODUCT_STATUS.active,
    [Op.or]: [
      { name: { [Op.like]: `%${query}%` } },
      { description: { [Op.like]: `%${query}%` } },
    ],
  };

  if (categoryId) where.categoryId = categoryId;
  if (minPrice || maxPrice) {
    where.price = {};
    if (minPrice) where.price[Op.gte] = parseFloat(minPrice);
    if (maxPrice) where.price[Op.lte] = parseFloat(maxPrice);
  }

  const products = await Product.findAll({
    where,
    include: [
      {
        model: Category,
        attributes: ["categoryId", "name"],
      },
    ],
    limit: 20,
    order: [["rating", "DESC"]],
  });

  const productsDto = products.map((p) => productDTO(p));
  return SuccessMessage(res, "Search results fetched successfully", { products: productsDto });
});