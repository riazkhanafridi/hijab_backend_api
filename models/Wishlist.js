import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/dbConnect.js";
import User from "./User.js";
import Product from "./Product.js";

class Wishlist extends Model {}

Wishlist.init(
  {
    wishlistId: {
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
  },
  {
    sequelize,
    freezeTableName: true,
    modelName: "Wishlist",
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: [ "productId"],
      },
    ],
  }
);



    Product.hasMany(Wishlist, {
    foreignKey: "productId",
    onDelete: "CASCADE",
  });
  Wishlist.belongsTo(Product, {
    foreignKey: "productId",
  });

export default Wishlist;