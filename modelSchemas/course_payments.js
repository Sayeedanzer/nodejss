import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize.js";

const CoursePayment = sequelize.define("course_payments", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  user_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  course_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  razorpay_order_id: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  razorpay_payment_id: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  razorpay_signature: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  currency: {
    type: DataTypes.STRING(10),
    allowNull: true,
    defaultValue: "INR",
  },
  status: {
    type: DataTypes.ENUM("created", "paid", "failed", "refunded"),
    allowNull: true,
    defaultValue: "created",
  },
  created_at: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
  },
  updated_at: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
  },
  batch_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
    payment_method: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
   coupon_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: "coupons", // table name
        key: "id",
      },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
}, {
  tableName: "course_payments",
  timestamps: false,
});

export default CoursePayment;