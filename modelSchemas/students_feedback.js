import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize.js";

const StudentsFeedback = sequelize.define("students_feedback", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  user_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  heading: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  paragraph: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  video: {
    type: DataTypes.STRING(500),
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
  tableName: "students_feedback",
  timestamps: false,
});

export default StudentsFeedback;
