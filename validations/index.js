import Joi from "joi";
import {
  CATEGORY_STATUS,
  PRODUCT_STATUS,
  ORDER_STATUS,
  PAYMENT_METHOD,
  REVIEW_STATUS,
  USER_ROLES,
  USER_STATUS,
} from "../config/constants.js";

// ============================================
// REUSABLE SCHEMA PARTS
// ============================================

const phoneSchema = Joi.string()
  .pattern(/^(\+923\d{9}|03\d{9})$/)
  .required()
  .messages({
    "string.pattern.base":
      "Phone number must start with +923 or 03 and contain 10 digits after it.",
    "string.empty": "Phone number is required.",
    "any.required": "Phone number is required.",
  });

const emailSchema = Joi.string()
  .email({ tlds: { allow: true } })
  .required()
  .messages({
    "string.email": "Please enter a valid email address.",
    "string.empty": "Email is required.",
    "any.required": "Email is required.",
  });

const passwordSchema = Joi.string()
  .pattern(
    new RegExp(
      '^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[!@#$%^&*(),.?":{}|<>]).{8,15}$'
    )
  )
  .required()
  .messages({
    "string.pattern.base":
      "Password must include at least 1 uppercase letter, 1 lowercase letter, 1 number, 1 special character, and be 8-15 characters long",
  });

const stringValidation = (fieldName) =>
  Joi.string()
    .required()
    .messages({
      "string.empty": `${fieldName} is required.`,
      "any.required": `${fieldName} is required.`,
    });

// ============================================
// CATEGORY SCHEMAS
// ============================================

export const addUpdateCategorySchema = Joi.object({
  name: stringValidation("Category name")
    .max(100)
    .messages({
      "string.max": "Category name must not exceed 100 characters",
    }),

  description: Joi.string()
    .allow("", null)
    .max(2000)
    .optional()
    .messages({
      "string.max": "Description must not exceed 2000 characters",
    }),

  status: Joi.string()
    .valid(...Object.values(CATEGORY_STATUS))
    .required()
    .messages({
      "any.only": `Status must be one of ${Object.values(CATEGORY_STATUS).join(
        ", "
      )}`,
      "string.empty": "Status is required",
      "any.required": "Status is required",
    }),

  image: Joi.string().allow(null, "").optional(),
});

// ============================================
// PRODUCT SCHEMAS
// ============================================

export const addUpdateProductSchema = Joi.object({
  name: stringValidation("Product name")
    .min(2)
    .max(150)
    .messages({
      "string.min": "Product name must be at least 2 characters",
      "string.max": "Product name must not exceed 150 characters",
    }),

  description: Joi.string()
    .allow("", null)
    .max(5000)
    .optional()
    .messages({
      "string.max": "Description must not exceed 5000 characters",
    }),

  price: Joi.number()
    .precision(2)
    .positive()
    .required()
    .messages({
      "number.base": "Price must be a valid number",
      "number.positive": "Price must be greater than 0",
      "any.required": "Price is required",
    }),

  stock: Joi.number()
    .integer()
    .min(0)
    .required()
    .messages({
      "number.base": "Stock must be a valid number",
      "number.integer": "Stock must be a whole number",
      "number.min": "Stock cannot be negative",
      "any.required": "Stock is required",
    }),

  categoryId: Joi.number()
    .integer()
    .positive()
    .required()
    .messages({
      "number.base": "Category ID must be a number",
      "number.positive": "Category ID must be valid",
      "any.required": "Category ID is required",
    }),

  colors: Joi.string()
    .allow("", null)
    .optional()
    .messages({
      "string.base": "Colors must be a valid JSON array",
    }),

  sizes: Joi.string()
    .allow("", null)
    .optional()
    .messages({
      "string.base": "Sizes must be a valid JSON array",
    }),

  status: Joi.string()
    .valid(...Object.values(PRODUCT_STATUS))
    .optional()
    .default(PRODUCT_STATUS.active)
    .messages({
      "any.only": `Status must be one of ${Object.values(PRODUCT_STATUS).join(
        ", "
      )}`,
    }),
}).unknown(true);

// ============================================
// WISHLIST SCHEMAS
// ============================================

export const addToWishlistSchema = Joi.object({
  productId: Joi.number()
    .integer()
    .positive()
    .required()
    .messages({
      "number.base": "Product ID must be a number",
      "number.positive": "Product ID must be valid",
      "any.required": "Product ID is required",
    }),
});


// CART SCHEMAS


export const addToCartSchema = Joi.object({
  productId: Joi.number()
    .integer()
    .positive()
    .required()
    .messages({
      "number.base": "Product ID must be a number",
      "number.positive": "Product ID must be valid",
      "any.required": "Product ID is required",
    }),

  quantity: Joi.number()
    .integer()
    .min(1)
    .required()
    .messages({
      "number.base": "Quantity must be a number",
      "number.integer": "Quantity must be a whole number",
      "number.min": "Quantity must be at least 1",
      "any.required": "Quantity is required",
    }),

  size: Joi.string()
    .allow("", null)
    .optional()
    .messages({
      "string.base": "Size must be a valid string",
    }),

  color: Joi.string()
    .allow("", null)
    .optional()
    .messages({
      "string.base": "Color must be a valid string",
    }),
});

export const updateCartSchema = Joi.object({
  quantity: Joi.number()
    .integer()
    .min(0)
    .required()
    .messages({
      "number.base": "Quantity must be a number",
      "number.integer": "Quantity must be a whole number",
      "number.min": "Quantity cannot be negative",
      "any.required": "Quantity is required",
    }),

  size: Joi.string()
    .allow("", null)
    .optional()
    .messages({
      "string.base": "Size must be a valid string",
    }),

  color: Joi.string()
    .allow("", null)
    .optional()
    .messages({
      "string.base": "Color must be a valid string",
    }),
});

// ============================================
// ORDER SCHEMAS
// ============================================

export const createOrderSchema = Joi.object({
  shippingAddress: stringValidation("Shipping address")
    .min(5)
    .max(255)
    .messages({
      "string.min": "Shipping address must be at least 5 characters",
      "string.max": "Shipping address must not exceed 255 characters",
    }),

  postalCode: stringValidation("Postal code")
    .pattern(/^[0-9A-Z\-]{3,10}$/)
    .messages({
      "string.pattern.base": "Postal code format is invalid",
    }),

  city: stringValidation("City")
    .max(50)
    .messages({
      "string.max": "City must not exceed 50 characters",
    }),

    email: emailSchema,

  country: stringValidation("Country")
    .max(50)
    .messages({
      "string.max": "Country must not exceed 50 characters",
    }),

  phone: phoneSchema,

  paymentMethod: Joi.string()
    .valid(...Object.values(PAYMENT_METHOD))
    .required()
    .messages({
      "any.only": `Payment method must be one of ${Object.values(PAYMENT_METHOD).join(", ")}`,
      "any.required": "Payment method is required",
    }),

  notes: Joi.string()
    .allow("", null)
    .max(500)
    .optional()
    .messages({
      "string.max": "Notes must not exceed 500 characters",
    }),
});

export const updateOrderStatusSchema = Joi.object({
  status: Joi.string()
    .valid(...Object.values(ORDER_STATUS))
    .required()
    .messages({
      "any.only": `Status must be one of ${Object.values(ORDER_STATUS).join(", ")}`,
      "any.required": "Status is required",
    }),

  trackingNumber: Joi.string()
    .allow("", null)
    .max(100)
    .optional()
    .messages({
      "string.max": "Tracking number must not exceed 100 characters",
    }),
});

export const cancelOrderSchema = Joi.object({
  cancelReason: Joi.string()
    .allow("", null)
    .max(500)
    .optional()
    .messages({
      "string.max": "Cancel reason must not exceed 500 characters",
    }),
  reason: Joi.string()
    .allow("", null)
    .max(500)
    .optional()
    .messages({
      "string.max": "Reason must not exceed 500 characters",
    }),
}).unknown(true);


// REVIEW SCHEMAS


export const addReviewSchema = Joi.object({
  productId: Joi.number()
    .integer()
    .positive()
    .required()
    .messages({
      "number.base": "Product ID must be a number",
      "number.positive": "Product ID must be valid",
      "any.required": "Product ID is required",
    }),

  rating: Joi.number()
    .integer()
    .min(1)
    .max(5)
    .required()
    .messages({
      "number.base": "Rating must be a number",
      "number.integer": "Rating must be a whole number",
      "number.min": "Rating must be at least 1",
      "number.max": "Rating must be at most 5",
      "any.required": "Rating is required",
    }),

  title: stringValidation("Review title")
    .min(2)
    .max(100)
    .messages({
      "string.min": "Review title must be at least 2 characters",
      "string.max": "Review title must not exceed 100 characters",
    }),

  comment: stringValidation("Review comment")
    .min(10)
    .max(2000)
    .messages({
      "string.min": "Review comment must be at least 10 characters",
      "string.max": "Review comment must not exceed 2000 characters",
    }),

  orderId: Joi.number()
    .integer()
    .positive()
    .optional()
    .allow(null)
    .messages({
      "number.base": "Order ID must be a number",
      "number.positive": "Order ID must be valid",
    }),
});

export const updateReviewSchema = Joi.object({
  rating: Joi.number()
    .integer()
    .min(1)
    .max(5)
    .optional()
    .messages({
      "number.base": "Rating must be a number",
      "number.integer": "Rating must be a whole number",
      "number.min": "Rating must be at least 1",
      "number.max": "Rating must be at most 5",
    }),

  title: Joi.string()
    .min(2)
    .max(100)
    .optional()
    .messages({
      "string.min": "Review title must be at least 2 characters",
      "string.max": "Review title must not exceed 100 characters",
    }),

  comment: Joi.string()
    .min(10)
    .max(2000)
    .optional()
    .messages({
      "string.min": "Review comment must be at least 10 characters",
      "string.max": "Review comment must not exceed 2000 characters",
    }),
});

export const markHelpfulSchema = Joi.object({
  helpful: Joi.boolean()
    .required()
    .messages({
      "boolean.base": "Helpful must be true or false",
      "any.required": "Helpful parameter is required",
    }),
});


// USER SCHEMAS (for future use)


export const loginSchema = Joi.object({
  email: emailSchema,
  password: Joi.string()
    .required()
    .messages({
      "string.empty": "Password is required",
      "any.required": "Password is required",
    }),
});

export const registerSchema = Joi.object({
  firstName: stringValidation("First name")
    .min(2)
    .max(50)
    .messages({
      "string.min": "First name must be at least 2 characters",
      "string.max": "First name must not exceed 50 characters",
    }),

  lastName: stringValidation("Last name")
    .min(2)
    .max(50)
    .messages({
      "string.min": "Last name must be at least 2 characters",
      "string.max": "Last name must not exceed 50 characters",
    }),

  email: emailSchema,

  phone: phoneSchema,

  password: passwordSchema,

  role: Joi.string()
    .valid(...Object.values(USER_ROLES).filter((r) => r !== USER_ROLES.admin))
    .optional()
    .default(USER_ROLES.user)
    .messages({
      "any.only": `Role must be one of ${Object.values(USER_ROLES)
        .filter((r) => r !== USER_ROLES.admin)
        .join(", ")}`,
    }),
});

export const updateUserSchema = Joi.object({
  firstName: Joi.string()
    .min(2)
    .max(50)
    .optional()
    .messages({
      "string.min": "First name must be at least 2 characters",
      "string.max": "First name must not exceed 50 characters",
    }),

  lastName: Joi.string()
    .min(2)
    .max(50)
    .optional()
    .messages({
      "string.min": "Last name must be at least 2 characters",
      "string.max": "Last name must not exceed 50 characters",
    }),

  email: Joi.string()
    .email({ tlds: { allow: true } })
    .optional()
    .messages({
      "string.email": "Please enter a valid email address",
    }),

  phone: Joi.string()
    .pattern(/^(\+923\d{9}|03\d{9})$/)
    .optional()
    .messages({
      "string.pattern.base":
        "Phone number must start with +923 or 03 and contain 10 digits after it.",
    }),

  shippingAddress: Joi.string()
    .min(5)
    .max(255)
    .optional()
    .messages({
      "string.min": "Address must be at least 5 characters",
      "string.max": "Address must not exceed 255 characters",
    }),

  postalCode: Joi.string()
    .pattern(/^[0-9A-Z\-]{3,10}$/)
    .optional()
    .messages({
      "string.pattern.base": "Postal code format is invalid",
    }),

  city: Joi.string()
    .max(50)
    .optional()
    .messages({
      "string.max": "City must not exceed 50 characters",
    }),

  country: Joi.string()
    .max(50)
    .optional()
    .messages({
      "string.max": "Country must not exceed 50 characters",
    }),

  profileImage: Joi.string().allow(null, "").optional(),
});

export const updatePasswordSchema = Joi.object({
  currentPassword: Joi.string()
    .required()
    .messages({
      "string.empty": "Current password is required",
      "any.required": "Current password is required",
    }),

  newPassword: passwordSchema.label("New Password"),

  confirmPassword: Joi.string()
    .required()
    .valid(Joi.ref("newPassword"))
    .messages({
      "any.only": "Passwords do not match",
      "any.required": "Confirm password is required",
    }),
});


// CHECKOUT SCHEMA (Alternative - more detailed)


export const checkoutSchema = Joi.object({
  // Customer Info
  firstName: stringValidation("First name")
    .min(2)
    .max(50),

  lastName: stringValidation("Last name")
    .min(2)
    .max(50),

  email: emailSchema,

  phone: phoneSchema,

  // Shipping Address
  shippingAddress: stringValidation("Shipping address")
    .min(5)
    .max(255),

  postalCode: stringValidation("Postal code")
    .pattern(/^[0-9A-Z\-]{3,10}$/)
    .messages({
      "string.pattern.base": "Postal code format is invalid",
    }),

  city: stringValidation("City")
    .max(50),

  country: stringValidation("Country")
    .max(50),

  // Payment
  paymentMethod: Joi.string()
    .valid(...Object.values(PAYMENT_METHOD))
    .required()
    .messages({
      "any.only": `Payment method must be one of ${Object.values(PAYMENT_METHOD).join(", ")}`,
    }),

  // Optional
  notes: Joi.string()
    .allow("", null)
    .max(500)
    .optional(),

  agreeToTerms: Joi.boolean()
    .valid(true)
    .required()
    .messages({
      "any.only": "You must agree to the terms and conditions",
    }),
});