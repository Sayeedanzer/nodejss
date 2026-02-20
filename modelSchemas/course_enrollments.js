import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize.js";

const CourseEnrollment = sequelize.define("course_enrollments", {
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
  isItUserPaid: {
    type: DataTypes.BOOLEAN,
    allowNull: true,
    defaultValue: false,
  },
  enrolled_at: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
  },
  payment_method: {
    type: DataTypes.STRING(50),
    allowNull: true,
  },
  enrollment_date: {
    type: DataTypes.DATE,
    allowNull: true,
    defaultValue: DataTypes.NOW,
  },
  discount_code: {
    type: DataTypes.STRING(50),
    allowNull: true,
  },
  is_certified: {
    type: DataTypes.BOOLEAN,
    allowNull: true,
    defaultValue: false,
  },
  completion_status: {
    type: DataTypes.STRING(20),
    allowNull: true,
    defaultValue: "in-progress",
  },
  batch_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  course_batch_status_for_student: {
    type: DataTypes.ENUM("active", "inactive"),
    allowNull: true,
    defaultValue: "active",
  },
}, {
  tableName: "course_enrollments",
  timestamps: false,
});

export default CourseEnrollment;
