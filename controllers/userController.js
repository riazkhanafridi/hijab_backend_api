import User from "../models/User.js";
import SuccessMessage from "../utils/SuccessMessage.js";
import ErrorHandler from "../utils/errorHandler.js";
import AsyncWrapper from "../utils/AsyncWrapper.js";
import { userDTO } from "../services/Dtos.js";
import {
  deleteCache,
  getCache,
  setCache,
  clearCacheByPrefix,
} from "../utils/cache.Utils.js";
import { USER_ROLES, USER_STATUS } from "../config/constants.js";
import { fn, Op, col, literal } from "sequelize";

import { uploadToCloudinary } from "../utils/cloudinaryUpload.js";
import cloudinary from "../config/cloudinary.js";
import bcrypt from "bcrypt";
import { generateTokens, storeTokens } from "../services/JwtService.js";

// ─────────────────────────────────────────────
// ADMIN — Get All Users (paginated + filtered)
// ─────────────────────────────────────────────
export const getAllUsers = AsyncWrapper(async (req, res, next) => {
  let { page = 1, limit = 10, status, search, role } = req.query;

  page = parseInt(page);
  limit = parseInt(limit);
  const cacheKey = `users:list:${page}:${limit}:${status || ""}:${search || ""}:${role || ""}`;

  const cached = getCache(cacheKey);
  if (cached) {
    return SuccessMessage(res, "Users fetched from cache successfully", cached);
  }

  const offset = (page - 1) * limit;
  const where = {};

  if (status) {
    const statusArray = Array.isArray(status) ? status : status.split(",");
    where.status = { [Op.in]: statusArray.map((s) => s.toUpperCase()) };
  }

  if (role) {
    where.role = role.toUpperCase();
  }

  if (search) {
    where[Op.or] = [
      { fullName: { [Op.like]: `%${search}%` } },
      { email: { [Op.like]: `%${search}%` } },
      { phone: { [Op.like]: `%${search}%` } },
    ];
  }

  const { count, rows } = await User.findAndCountAll({
    where,
    limit,
    offset,
    order: [["createdAt", "DESC"]],
    attributes: { exclude: ["password"] },
  });

  const totalPages = Math.ceil(count / limit);
  const usersData = rows.map((user) => userDTO(user));

  const result = {
    usersData,
    pagination: {
      total: count,
      page,
      limit,
      totalPages,
    },
  };

  setCache(cacheKey, result);
  return SuccessMessage(res, "Users fetched successfully", result);
});

// ─────────────────────────────────────────────
// ADMIN — Get User Stats
// ─────────────────────────────────────────────
export const getUserStats = AsyncWrapper(async (req, res, next) => {
  const cacheKey = "users:stats";
  const cachedStats = getCache(cacheKey);
  if (cachedStats) {
    return SuccessMessage(res, "User stats fetched from cache successfully", {
      statsData: cachedStats,
    });
  }

  const stats = await User.findAll({
    attributes: [
      [fn("COUNT", col("userId")), "totalUsers"],
      [
        fn(
          "SUM",
          literal(`CASE WHEN status = '${USER_STATUS.active}' THEN 1 ELSE 0 END`)
        ),
        "activeUsers",
      ],
      [
        fn(
          "SUM",
          literal(`CASE WHEN status = '${USER_STATUS.inactive}' THEN 1 ELSE 0 END`)
        ),
        "inactiveUsers",
      ],
      [
        fn(
          "SUM",
          literal(`CASE WHEN role = '${USER_ROLES.admin}' THEN 1 ELSE 0 END`)
        ),
        "adminCount",
      ],
      [
        fn(
          "SUM",
          literal(`CASE WHEN role = '${USER_ROLES.user}' THEN 1 ELSE 0 END`)
        ),
        "customerCount",
      ],
    ],
    raw: true,
  });

  const statsData = stats[0] || {
    totalUsers: 0,
    activeUsers: 0,
    inactiveUsers: 0,
    adminCount: 0,
    customerCount: 0,
  };

  setCache(cacheKey, statsData);
  return SuccessMessage(res, "User stats fetched successfully", { statsData });
});

// ─────────────────────────────────────────────
// ADMIN — Get Single User by ID
// ─────────────────────────────────────────────
export const getUserById = AsyncWrapper(async (req, res, next) => {
  const { userId } = req.params;

  const cacheKey = `user:id:${userId}`;
  const cached = getCache(cacheKey);
  if (cached) {
    return SuccessMessage(res, "User fetched from cache successfully", cached);
  }

  const user = await User.findByPk(userId, {
    attributes: { exclude: ["password"] },
  });

  if (!user) return next(new ErrorHandler(`No user found with id: ${userId}`, 404));

  const userData = userDTO(user);
  setCache(cacheKey, { userData });
  return SuccessMessage(res, "User fetched successfully", { userData });
});

export const registerAdmin = AsyncWrapper(async (req, res, next) => {
  const adminAccount = await User.findOne({
    where: { role: USER_ROLES.admin },
  });
  if (adminAccount) {
    return next(new ErrorHandler("Account cannot be created", 400));
  }

  const password = await bcrypt.hash("Khan@1234", 10);
  const user = await User.create({
    firstName: "Admin ",
    lastName: "khan",
    email: "admin@gmail.com",
    status: USER_STATUS.active,
    phone: "+03333000242",
    password,
    role: USER_ROLES.admin,
  });

  return SuccessMessage(res, "Account created successfully", user);
});

export const login = AsyncWrapper(async (req, res, next) => {
  const { email, password } = req.body;
  const user = await User.findOne({ where: { email } });
  if (!user) {
    return next(new ErrorHandler("Incorrect email or password", 403));
  }
  if (user.lockUntil && user.lockUntil > new Date()) {
    const unlockTime = user.lockUntil.toLocaleString();
    return next(
      new ErrorHandler(`Account is locked. Try again after: ${unlockTime}`, 400)
    );
  }

  const isMatch = await bcrypt.compare(password, user.password);

  if (!isMatch) {
    user.passwordRetries += 1;

    // Lock account if tries reach 5
    if (user.passwordRetries >= envVariables.maxPasswordAttempts) {
      user.lockUntil = new Date(Date.now() + 10 * 60 * 60 * 1000);
    }

    user.save();
    return next(new ErrorHandler("Incorrect email or password", 422));
  }

  user.passwordRetries = 0;
  user.lockUntil = null;
  await user.save();
  if (user.status === USER_STATUS.blocked) {
    return next(
      new ErrorHandler("Your account has been blocked by admin", 403)
    );
  }

  const { accessToken, refreshToken } = generateTokens({
    userId: user.userId,
    role: user.role,
  });

  await storeTokens(accessToken, refreshToken, user.userId);

  const userData = userDTO(user);
  return SuccessMessage(res, "Logged in successfully", {
    userData,
    accessToken,
    refreshToken,
  });
});
export const createUser = AsyncWrapper(async (req, res, next) => {
  const {
    firstName,
    lastName,
    email,
    phone,
    password,
    role,
    shippingAddress,
    postalCode,
    city,
    country,
  } = req.body;

  if (!firstName || !lastName || !email || !password) {
    return next(
      new ErrorHandler("First name, last name, email and password are required", 400)
    );
  }

  const formattedEmail = email.trim().toLowerCase();

  const existing = await User.findOne({ where: { email: formattedEmail } });
  if (existing) return next(new ErrorHandler("Email already registered", 409));

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  let profileImage, profileImagePublicId;
  if (req.file) {
    const uploadResult = await uploadToCloudinary(req.file.buffer, "users");
    profileImage = uploadResult.secure_url;
    profileImagePublicId = uploadResult.public_id;
  }

  const user = await User.create({
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    email: formattedEmail,
    phone: phone?.trim(),
    password: hashedPassword,
    role: role ? role.toUpperCase() : USER_ROLES.user,
    status: USER_STATUS.active,
    emailVerified: false,
    shippingAddress: shippingAddress?.trim(),
    postalCode: postalCode?.trim(),
    city: city?.trim(),
    country: country?.trim(),
    profileImage,
    profileImagePublicId,
  });

  clearCacheByPrefix("users");
  deleteCache("users:stats");

  const userData = userDTO(user);
  return SuccessMessage(res, "User created successfully", { userData }, 201);
});
export const toggleUserStatus = AsyncWrapper(async (req, res, next) => {
  const { userId } = req.params;

  const user = await User.findByPk(userId);
  if (!user) return next(new ErrorHandler("User not found", 404));

  // Prevent admin from deactivating themselves
  if (user.userId === req.user.userId) {
    return next(new ErrorHandler("You cannot change your own status", 400));
  }

  user.status =
    user.status === USER_STATUS.active ? USER_STATUS.inactive : USER_STATUS.active;

  await user.save();

  clearCacheByPrefix("users");
  deleteCache(`user:id:${userId}`);

  const userData = userDTO(user);
  return SuccessMessage(res, `User status updated to ${user.status}`, { userData });
});

export const deleteUser = AsyncWrapper(async (req, res, next) => {
  const { userId } = req.params;

  const user = await User.findByPk(userId);
  if (!user) return next(new ErrorHandler("User not found", 404));

  if (user.userId === req.user.userId) {
    return next(new ErrorHandler("You cannot delete your own account", 400));
  }

  if (user.profileImagePublicId) {
    await cloudinary.uploader.destroy(user.profileImagePublicId);
  }

  await user.destroy();

  clearCacheByPrefix("users");
  deleteCache(`user:id:${userId}`);

  return SuccessMessage(res, "User deleted successfully");
});

// ─────────────────────────────────────────────
// USER — Get Own Profile
// ─────────────────────────────────────────────
export const getMyProfile = AsyncWrapper(async (req, res, next) => {
  const userId = req.user.userId;

  const cacheKey = `user:profile:${userId}`;
  const cached = getCache(cacheKey);
  if (cached) {
    return SuccessMessage(res, "Profile fetched from cache successfully", cached);
  }

  const user = await User.findByPk(userId, {
    attributes: { exclude: ["password"] },
  });

  if (!user) return next(new ErrorHandler("User not found", 404));

  const userData = userDTO(user);
  setCache(cacheKey, { userData });
  return SuccessMessage(res, "Profile fetched successfully", { userData });
});
export const updateMyProfile = AsyncWrapper(async (req, res, next) => {
  const userId = req.user.userId;
  const { firstName, lastName, phone, shippingAddress, postalCode, city, country } =
    req.body;

  const user = await User.findByPk(userId);
  if (!user) return next(new ErrorHandler("User not found", 404));

  // 🔹 Format inputs like category
  const formattedFirstName = firstName ? firstName.trim() : undefined;
  const formattedLastName = lastName ? lastName.trim() : undefined;
  const formattedPhone = phone ? phone.trim() : undefined;

  // 🔹 Image Update (Same Pattern as Category)
  if (req.file) {
    if (user.profileImagePublicId) {
      await cloudinary.uploader.destroy(user.profileImagePublicId);
    }

    const uploadResult = await uploadToCloudinary(req.file.buffer, "users");

    user.profileImage = uploadResult.secure_url;
    user.profileImagePublicId = uploadResult.public_id;
  }

  // 🔹 Update only if provided
  if (formattedFirstName) user.firstName = formattedFirstName;
  if (formattedLastName) user.lastName = formattedLastName;
  if (formattedPhone) user.phone = formattedPhone;
  if (shippingAddress) user.shippingAddress = shippingAddress.trim();
  if (postalCode) user.postalCode = postalCode.trim();
  if (city) user.city = city.trim();
  if (country) user.country = country.trim();

  await user.save();

  // 🔹 Clear Cache Like Category
  deleteCache(`user:profile:${userId}`);
  deleteCache(`user:id:${userId}`);
  clearCacheByPrefix("users");

  const userData = userDTO(user);

  return SuccessMessage(res, "Profile updated successfully", { userData });
});
// ─────────────────────────────────────────────
// USER — Change Own Password
// ─────────────────────────────────────────────
export const changePassword = AsyncWrapper(async (req, res, next) => {
  const userId = req.user.userId;
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return next(new ErrorHandler("Current and new password are required", 400));
  }

  if (currentPassword === newPassword) {
    return next(
      new ErrorHandler("New password must be different from current password", 400)
    );
  }

  const user = await User.findByPk(userId);
  if (!user) return next(new ErrorHandler("User not found", 404));

  const isMatch = await bcrypt.compare(currentPassword, user.password);
  if (!isMatch) return next(new ErrorHandler("Current password is incorrect", 401));

  const salt = await bcrypt.genSalt(10);
  user.password = await bcrypt.hash(newPassword, salt);
  await user.save();

  return SuccessMessage(res, "Password changed successfully");
});