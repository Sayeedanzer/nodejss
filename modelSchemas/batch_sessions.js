// ModelsSchema/batch_sessions.schema.js

import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize.js";

const BatchSession = sequelize.define("batch_sessions", {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  batch_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  instructor_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  session_number: {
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
  status: {
    type: DataTypes.ENUM("hide", "show"),
    allowNull: true,
    defaultValue: "show",
  },
  meeting_link: {
    type: DataTypes.STRING(500),
    allowNull: true,
  },
  video_link: {
    type: DataTypes.STRING(500),
    allowNull: true,
  },
  pdf_link: {
    type: DataTypes.STRING(255),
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
  tableName: "batch_sessions",
  timestamps: false,
});

export default BatchSession;
