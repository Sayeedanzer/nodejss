import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize.js";

const CourseCategory = sequelize.define("course_categories", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  category: {
    type: DataTypes.STRING(55),
    allowNull: false,
  },
  sub_categories: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
}, {
  tableName: "course_categories",
  timestamps: false,
});

export default CourseCategory;
