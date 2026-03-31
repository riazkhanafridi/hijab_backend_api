import Category from "../models/Category.js";
import Product from "../models/Product.js";

import SuccessMessage from "../utils/SuccessMessage.js";
import ErrorHandler from "../utils/errorHandler.js";
import AsyncWrapper from "../utils/AsyncWrapper.js";
import { categoryDTO, productDTO } from "../services/Dtos.js";
import { deleteFile } from "../utils/fileHandler.js";
import { deleteCache, getCache, setCache, clearCacheByPrefix } from "../utils/cache.Utils.js";
import { CATEGORY_STATUS, FOLDERS_NAME } from "../config/constants.js";
import { fn, Op, col, literal } from "sequelize";
import { uploadToCloudinary } from "../utils/cloudinaryUpload.js";
import cloudinary from "../config/cloudinary.js";






export const getAllCategories = AsyncWrapper(async (req, res, next) => {
  let { page = 1, limit = 10, status, search } = req.query;

  page = parseInt(page);
  limit = parseInt(limit);
  const cacheKey = `categories:list:${page}:${limit}:${status || ""}:${search || ""}`;

  // attempt to read from cache
  const cached = getCache(cacheKey);
  if (cached) {
    return SuccessMessage(res, "Categories fetched from cache successfully", cached);
  }

  const offset = (page - 1) * limit;
  const where = {};

  // Status filter
  if (status) {
    const statusArray = Array.isArray(status) ? status : status.split(",");
    where.status = { [Op.in]: statusArray.map((s) => s.toUpperCase()) };
  }

  // Search filter
  if (search) {
    where.name = { [Op.like]: `%${search}%` };
  }

  const { count, rows } = await Category.findAndCountAll({
    where,
    limit,
    offset,
    order: [["createdAt", "DESC"]],
  });

  const totalPages = Math.ceil(count / limit);
  const categoryData = rows.map((category) => categoryDTO(category));

  const result = {
    categoryData,
    pagination: {
      total: count,
      page,
      limit,
      totalPages,
    },
  };

  setCache(cacheKey, result);
  return SuccessMessage(res, "Categories fetched successfully", result);
});


export const getCategoryOptions = AsyncWrapper(async (req, res, next) => {
  // Check cache first
  let cachedCategories = getCache("category:options");
  if (cachedCategories) {
    return SuccessMessage(res, "Categories fetched from cache successfully", {
      categoryData: cachedCategories,
    });
  }

  const categories = await Category.findAll({
    attributes: ["categoryId", "name"],
    where: { status: "ACTIVE" },
    order: [["name", "ASC"]],
  });

  const categoryData = categories.map((item) => categoryDTO(item));

  // Store in cache
  setCache("category:options", categoryData);

  return SuccessMessage(res, "Categories fetched successfully", {
    categoryData,
  });
});

export const addCategory = AsyncWrapper(async (req, res, next) => {
  const { name, description, status } = req.body;

  if (!name) return next(new ErrorHandler("Category name is required", 400));
  const formattedName = name.trim().toLowerCase();

  const existing = await Category.findOne({ where: { name: formattedName } });
  if (existing) return next(new ErrorHandler("Category name already exists", 409));

  let image, imagePublicId;
  if (req.file) {
    const uploadResult = await uploadToCloudinary(req.file.buffer, "categories");
    image = uploadResult.secure_url;
    imagePublicId = uploadResult.public_id;
  }

  const category = await Category.create({
    name: formattedName,
    description,
    status: status ? status.toUpperCase() : CATEGORY_STATUS.active,
    image,
    imagePublicId,
  });

  // invalidate related caches
  deleteCache("category:options");
  clearCacheByPrefix("categories");

  const categoryData = categoryDTO(category);
  return SuccessMessage(res, "Category created successfully", { categoryData }, 201);
});




// Get Category by ID
export const getCategoryById = AsyncWrapper(async (req, res, next) => {
  try {
    const { id } = req.params;

    const cacheKey = `category:id:${id}`;
    const cached = getCache(cacheKey);
    if (cached) {
      return SuccessMessage(res, "Category retrieved from cache successfully", cached);
    }

    const category = await Category.findByPk(id);

    if (!category) {
      return next(new ErrorHandler(`No category found with id: ${id}`, 404));
    }

    setCache(cacheKey, category);
    return SuccessMessage(res, "Category retrieved successfully.", category);
  } catch (error) {
    return next(new ErrorHandler("Error fetching category", 500));
  }
});

export const getCategoryItems = AsyncWrapper(async (req, res, next) => {
  const { categoryId } = req.params;
  const { page = 1, limit = 10, status, search } = req.query;

  const cacheKey = `category:items:${categoryId}:${page}:${limit}:${status || ""}:${search || ""}`;
  const cached = getCache(cacheKey);
  if (cached) {
    return SuccessMessage(res, "Items fetched from cache successfully", cached);
  }

  const offset = (page - 1) * limit;
  const where = { categoryId };

  if (status) {
    const statusArray = Array.isArray(status) ? status : status.split(",");
    where.status = { [Op.in]: statusArray.map((s) => s.toUpperCase()) };
  }

  // Search filter
  if (search) {
    const searchCondition = isNaN(search)
      ? { name: { [Op.like]: `%${search}%` } } // PostgreSQL
      : { productId: search }; // numeric search for productId

    Object.assign(where, searchCondition);
  }

  const { count, rows } = await Product.findAndCountAll({
    where,
    include: [
      {
        model: Category,
        attributes: ["categoryId", "name"],
      },
    ],
    limit: parseInt(limit),
    offset: parseInt(offset),
    order: [["createdAt", "DESC"]],
  });

  const totalPages = Math.ceil(count / limit);
  const itemsData = rows.map((item) => productDTO(item));
  const result = {
    itemsData,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages,
    },
  };

  setCache(cacheKey, result);
  return SuccessMessage(res, "Items fetched successfully", result);
});

export const updateCategory = AsyncWrapper(async (req, res, next) => {
  const { categoryId } = req.params;
  const { name, description, status } = req.body;

  const category = await Category.findByPk(categoryId);
  if (!category) return next(new ErrorHandler("Category not found", 404));

  const formattedName = name ? name.trim().toLowerCase() : undefined;

  if (formattedName && formattedName !== category.name) {
    const existing = await Category.findOne({
      where: { name: formattedName, categoryId: { [Op.ne]: categoryId } },
    });
    if (existing) return next(new ErrorHandler("Category name already exists", 409));
  }

  if (req.file) {
    // Delete old image from Cloudinary
    if (category.imagePublicId) {
      await cloudinary.uploader.destroy(category.imagePublicId);
    }

    const uploadResult = await uploadToCloudinary(req.file.buffer, "categories");
    category.image = uploadResult.secure_url;
    category.imagePublicId = uploadResult.public_id;
  }

  if (formattedName) category.name = formattedName;
  if (description) category.description = description;
  if (status) category.status = status.toUpperCase();

  await category.save();
  // invalidate caches
  deleteCache("category:options");
  clearCacheByPrefix("categories");
  clearCacheByPrefix("category:id");
  clearCacheByPrefix("category:items");

  const categoryData = categoryDTO(category);
  return SuccessMessage(res, "Category updated successfully", { categoryData });
});


export const getCategoryStats = AsyncWrapper(async (req, res, next) => {
  const cacheKey = "categories:stats";
  const cachedStats = getCache(cacheKey);
  if (cachedStats) {
    return SuccessMessage(res, "Category stats fetched from cache successfully", {
      statsData: cachedStats,
    });
  }

  const stats = await Category.findAll({
    attributes: [
      [fn("COUNT", col("categoryId")), "totalCategories"],
      [
        fn(
          "SUM",
          literal(
            `CASE WHEN status = '${CATEGORY_STATUS.active}' THEN 1 ELSE 0 END`
          )
        ),
        "activeCategories",
      ],
      [
        fn(
          "SUM",
          literal(
            `CASE WHEN status = '${CATEGORY_STATUS.inactive}' THEN 1 ELSE 0 END`
          )
        ),
        "inactiveCategories",
      ],
    ],
    raw: true,
  });

  const statsData = stats[0] || {
    totalCategories: 0,
    activeCategories: 0,
    inactiveCategories: 0,
  };

  setCache(cacheKey, statsData);

  return SuccessMessage(res, "Category stats fetched successfully", {
    statsData,
  });
});

export const deleteCategory = AsyncWrapper(async (req, res, next) => {
  const { categoryId } = req.params;

  const category = await Category.findByPk(categoryId);
  if (!category) {
    return next(new ErrorHandler("Category not found", 404));
  }

  // Delete associated image
  if (category.image) deleteFile(FOLDERS_NAME.category, category.image);

  // Soft delete
  await category.destroy();
  // invalidate cache keys
  deleteCache("category:options");
  clearCacheByPrefix("categories");
  clearCacheByPrefix("category:id");
  clearCacheByPrefix("category:items");

  return SuccessMessage(res, "Category deleted successfully");
});








