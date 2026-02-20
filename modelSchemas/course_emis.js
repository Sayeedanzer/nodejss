import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize.js";

const CourseEmi = sequelize.define("course_emis", {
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
  batch_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  payment_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  razorpay_payment_id: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  razorpay_signature: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  razorpay_order_id: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  video_index: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 1,
  },
  installment_amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  due_date: {
    type: DataTypes.DATEONLY,
    allowNull: false,
  },
  paid: {
    type: DataTypes.BOOLEAN,
    allowNull: true,
    defaultValue: false,
  },
  paid_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
  updated_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: "course_emis",
  timestamps: false,
});

export default CourseEmi;
