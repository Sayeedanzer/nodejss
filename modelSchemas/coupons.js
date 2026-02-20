import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize.js";

const Coupon = sequelize.define(
  "coupons",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    code: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
    },
    discount_percentage: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: false,
      validate: {
        min: 0,
        max: 100,
      },
    },
    start_date: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    end_date: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM("active", "inactive"),
      defaultValue: "active",
    },
    coupon_type: {
      type: DataTypes.ENUM("public", "private"),
      allowNull: false,
      defaultValue: "public",
    },
    max_usage: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 50 },
  },
  {
    tableName: "coupons",
    timestamps: true,
    underscored: true,
  }
);

export default Coupon;

// ALTER TABLE coupons
// ADD COLUMN max_usage INT NOT NULL DEFAULT 50;
