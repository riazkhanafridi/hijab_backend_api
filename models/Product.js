import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/dbConnect.js";
import { PRODUCT_STATUS } from "../config/constants.js";
import Category from "./Category.js";

class Product extends Model {}

Product.init(
  {
    productId: {
      type: DataTypes.BIGINT,
      primaryKey: true,
      autoIncrement: true,
    },
    categoryId: {
      type: DataTypes.BIGINT,
      allowNull: false,
      references: {
        model: "Category",
        key: "categoryId",
      },
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: { len: [2, 150] },
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
      validate: { len: [0, 5000] },
    },
    price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      validate: { min: 0 },
    },
    stock: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      validate: { min: 0 },
    },
    colors: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: [],
    },
    sizes: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: [],
    },
    images: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: [],
    },
    imagePublicIds: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: [],
    },
    status: {
      type: DataTypes.ENUM(...Object.values(PRODUCT_STATUS)),
      allowNull: false,
      defaultValue: PRODUCT_STATUS.active,
    },
    rating: {
      type: DataTypes.DECIMAL(2, 1),
      defaultValue: 0,
      validate: { min: 0, max: 5 },
    },
    reviewCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
  },
  {
    sequelize,
    freezeTableName: true,
    modelName: "Product",
    paranoid: true,
    timestamps: true,
  }
);

  Category.hasMany(Product, {
    foreignKey: "categoryId",
    onDelete: "CASCADE",
  });
  Product.belongsTo(Category, {
    foreignKey: "categoryId",
  });

export default Product;