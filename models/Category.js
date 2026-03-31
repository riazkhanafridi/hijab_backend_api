import { DataTypes, Model } from "sequelize";
import  {sequelize}  from "../config/dbConnect.js";
import { CATEGORY_STATUS } from "../config/constants.js";

class Category extends Model {}

Category.init(
  {
    categoryId: {
      type: DataTypes.BIGINT,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: { len: [2, 100] },
    },
      image: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
      validate: { len: [0, 2000] },
    },
    status: {
      type: DataTypes.ENUM(...Object.values(CATEGORY_STATUS)),
      allowNull: false,
      defaultValue: CATEGORY_STATUS.active,
    },
       imagePublicId: {
      type: DataTypes.STRING, // for Cloudinary deletion
    },
    
  },
  {
    sequelize,
    freezeTableName: true,
    modelName: "Category",
    paranoid: true,
    timestamps: true,
  }
);

export default Category;
