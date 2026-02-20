import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize.js";

const CourseOverview = sequelize.define("course_overview", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  course_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  long_overview: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  learning_outcomes: {
    type: DataTypes.TEXT("long"),
    allowNull: true,
  },
  requirements: {
    type: DataTypes.TEXT("long"),
    allowNull: true,
  },
  faqs: {
    type: DataTypes.TEXT("long"),
    allowNull: true,
  },
  created_at: {
    type: DataTypes.DATE,
    allowNull: true,
    defaultValue: DataTypes.NOW,
  },
  updated_at: {
    type: DataTypes.DATE,
    allowNull: true,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: "course_overview",
  timestamps: false,
});

export default CourseOverview;

