import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize.js";


const CouponUsage = sequelize.define(
  "coupon_usage",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    coupon_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    course_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    used_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "coupon_usage",
    timestamps: false,
    underscored: true,
  }
);

export default CouponUsage;
