import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/dbConnect.js";
import User from "./User.js";

class Cart extends Model {}

Cart.init(
  {
    cartId: {
      type: DataTypes.BIGINT,
      primaryKey: true,
      autoIncrement: true,
    },
 
    items: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: [],
     
    },
    totalItems: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    subtotal: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
    },
  },
  {
    sequelize,
    freezeTableName: true,
    modelName: "Cart",
    timestamps: true,
  }
);



export default Cart;