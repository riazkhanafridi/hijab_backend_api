
import "dotenv/config";

const envVariables = {

  appPort: process.env.PORT || 8000,
  appName: process.env.APP_NAME || "Abaya Store API",
  nodeEnv: process.env.NODE_ENV || "development",
  frontendUrl: process.env.FRONTEND_URL || "http://localhost:5173",



  dbUserName: process.env.DB_USERNAME || "root",
  dbPassword: process.env.DB_PASSWORD || "",
  dbHostName: process.env.DB_HOSTNAME || "localhost",
  dbName: process.env.DB_NAME || "backend_hijab_db",
  dbPort: process.env.DB_PORT || 3306,

  accessTokenSecret: process.env.ACCESS_TOKEN_SECRET || "default_access_token_secret",
  refreshTokenSecret: process.env.REFRESH_TOKEN_SECRET || "default_refresh_token_secret",
  accessTokenExpiry: process.env.ACCESS_TOKEN_EXPIRY || "7d",
  refreshTokenExpiry: process.env.REFRESH_TOKEN_EXPIRY || "30d",


  maxPasswordAttempts: parseInt(process.env.MAX_PASSWORD_ATTEMPTS || "5"),
  passwordResetExpiry: process.env.PASSWORD_RESET_EXPIRY || "15m",
  jwtSecret: process.env.JWT_SECRET || "your_jwt_secret_key",


  emailUser: process.env.EMAIL_USER || "your-email@gmail.com",
  emailPassword: process.env.EMAIL_PASSWORD || "",
  emailService: process.env.EMAIL_SERVICE || "gmail",
  emailFrom: process.env.EMAIL_FROM || "noreply@abayastore.com",



  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || "",
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || "",



};




export const PRODUCT_STATUS = {
  active: "ACTIVE",
  inactive: "INACTIVE",
};

export const ORDER_STATUS = {
  pending: "PENDING",
  processing: "PROCESSING",
  shipped: "SHIPPED",
  delivered: "DELIVERED",
  cancelled: "CANCELLED",
};

export const REVIEW_STATUS = {
  pending: "PENDING",
  approved: "APPROVED",
  rejected: "REJECTED",
};

export const USER_STATUS = {
  active: "ACTIVE",
  inactive: "INACTIVE",
  suspended: "SUSPENDED",
};

export const PAYMENT_METHOD = {
  cod: "CASH_ON_DELIVERY",
  card: "CARD",
  bank: "BANK_TRANSFER",
};

export const CATEGORY_STATUS = {
  active: "ACTIVE",
  inactive: "INACTIVE",
};

export const USER_ROLES = {
  user: "USER",
  admin: "ADMIN",
};

export const FOLDERS_NAME = {
  category: "categories",
  product: "products",
  user: "users",
};

export default envVariables;