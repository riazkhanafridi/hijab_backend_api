import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/dbConnect.js";
import { ORDER_STATUS, PAYMENT_METHOD } from "../config/constants.js";
import User from "./User.js";

class Order extends Model {}

Order.init(
  {
    orderId: {
      type: DataTypes.BIGINT,
      primaryKey: true,
      autoIncrement: true,
    },
    orderNumber: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    
    },
    userId: {
      type: DataTypes.BIGINT,
      allowNull: false,
      references: {
        model: "User",
        key: "userId",
      },
      onDelete: "CASCADE",
    },
    items: {
      type: DataTypes.JSON,
      allowNull: false,
  
    },
    shippingAddress: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    postalCode: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    city: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    country: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    phone: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    subtotal: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    tax: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
    },
    shippingCost: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
    },
    totalAmount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    paymentMethod: {
      type: DataTypes.ENUM(...Object.values(PAYMENT_METHOD)),
      allowNull: false,
      defaultValue: PAYMENT_METHOD.cod,
    },
    paymentStatus: {
      type: DataTypes.ENUM("PENDING", "COMPLETED", "FAILED"),
      defaultValue: "PENDING",
    },
    status: {
      type: DataTypes.ENUM(...Object.values(ORDER_STATUS)),
      defaultValue: ORDER_STATUS.pending,
    },
    trackingNumber: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    cancelReason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    sequelize,
    freezeTableName: true,
    modelName: "Order",
    paranoid: true,
    timestamps: true,
  }
);

  User.hasMany(Order, {
    foreignKey: "userId",
    onDelete: "CASCADE",
  });
  Order.belongsTo(User, {
    foreignKey: "userId",
  });

export default Order;