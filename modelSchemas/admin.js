// ModelsSchema/admin.schema.js

import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize.js";

const Admin = sequelize.define("admin", {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  name: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  email: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  password: {
    type: DataTypes.STRING(255),
    allowNull: false,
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
  phone: {
    type: DataTypes.BIGINT,
    allowNull: true,
  },
  bio: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  image: {
    type: DataTypes.STRING(500),
    allowNull: true,
    defaultValue: "https://img.freepik.com/premium-vector/upload-1_272430-663.jpg?semt=ais_hybrid&w=740",
  },
  otp: {
    type: DataTypes.STRING(6),
    allowNull: true,
  },
  otp_created_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  reset_token: {
    type: DataTypes.STRING(64),
    allowNull: true,
  },
  reset_token_created_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
}, {
  tableName: "admin",
  timestamps: false,
});

export default Admin;
