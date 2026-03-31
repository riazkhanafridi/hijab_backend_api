import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/dbConnect.js";
import { REVIEW_STATUS } from "../config/constants.js";
import User from "./User.js";
import Product from "./Product.js";
import Order from "./Order.js";

class Review extends Model {}

Review.init(
  {
    reviewId: {
      type: DataTypes.BIGINT,
      primaryKey: true,
      autoIncrement: true,
    },
    productId: {
      type: DataTypes.BIGINT,
      allowNull: false,
      references: {
        model: "Product",
        key: "productId",
      },
      onDelete: "CASCADE",
    },
 
    orderId: {
      type: DataTypes.BIGINT,
      allowNull: true,
      references: {
        model: "Order",
        key: "orderId",
      },
    },
    rating: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: { min: 1, max: 5 },
    },
    title: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: { len: [2, 100] },
    },
    comment: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: { len: [10, 2000] },
    },
    status: {
      type: DataTypes.ENUM(...Object.values(REVIEW_STATUS)),
      defaultValue: REVIEW_STATUS.pending,
    },
    helpful: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    unhelpful: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
  },
  {
    sequelize,
    freezeTableName: true,
    modelName: "Review",
    paranoid: true,
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ["productId"],
      },
    ],
  }
);



    Product.hasMany(Review, {
    foreignKey: "productId",
    onDelete: "CASCADE",
  });
  Review.belongsTo(Product, {
    foreignKey: "productId",
  });

    Order.hasMany(Review, {
    foreignKey: "orderId",
    onDelete: "SET NULL",
  });
  Review.belongsTo(Order, {
    foreignKey: "orderId",
  });

export default Review;