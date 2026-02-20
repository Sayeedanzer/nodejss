import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize.js";

const CourseBatch = sequelize.define("course_batches", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  course_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  instructor_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  start_time: {
    type: DataTypes.TIME,
    allowNull: false,
  },
  end_time: {
    type: DataTypes.TIME,
    allowNull: false,
  },
  start_date: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  course_type: {
    type: DataTypes.ENUM("Online", "Offline"),
    allowNull: false,
    defaultValue: "Online",
  },
  meeting_link: {
    type: DataTypes.STRING(500),
    allowNull: true,
  },
  course_batch_status_for_instructor: {
    type: DataTypes.ENUM("active", "inactive"),
    allowNull: true,
    defaultValue: "active",
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
  updated_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
  batch_number: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: 1,
  },
  status: {
    type: DataTypes.ENUM("active", "inactive"),
    allowNull: false,
    defaultValue: "active",
  },
  end_date: {
    type: DataTypes.DATEONLY,
    allowNull: true,
  },
  batch_name: {
    type: DataTypes.STRING(55),
    allowNull: true,
  },
}, {
  tableName: "course_batches",
  timestamps: false,
});

export default CourseBatch;
