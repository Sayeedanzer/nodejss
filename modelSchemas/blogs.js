// ModelsSchema/blogs.schema.js

import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize.js";

const Blog = sequelize.define("blogs", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  title: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  image: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  category: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  instructor_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  excerpt: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  content: {
    type: DataTypes.TEXT('long'),
    allowNull: true,
  },
  key_benefits: {
    type: DataTypes.TEXT('long'),
    allowNull: true,
  },
  publish_date: {
    type: DataTypes.DATEONLY,
    allowNull: true,
  },
  read_time: {
    type: DataTypes.STRING(50),
    allowNull: true,
  },
  comments_count: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: 0,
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
}, {
  tableName: "blogs",
  timestamps: false,
});

export default Blog;
