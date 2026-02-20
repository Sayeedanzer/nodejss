import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize.js"; // adjust path as needed

const Course = sequelize.define("courses", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  name: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  slug: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  overview: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  duration_time: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  level: {
    type: DataTypes.ENUM("Beginner", "Intermediate", "Advanced"),
    defaultValue: "Beginner",
  },
  certificate: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  amount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00,
  },
  is_installments: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  instructor_id: {
    type: DataTypes.INTEGER,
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
  deleted_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  payment_type: {
    type: DataTypes.ENUM("Free", "Paid"),
    defaultValue: "Paid",
  },
  instructor_name: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  students: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  price: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  category: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  image: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  video: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  is_upcoming: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  start_date: {
    type: DataTypes.DATEONLY,
    allowNull: true,
  },
  total_slots: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  enrolled: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  instructorBadge: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  sub_categories: {
    type: DataTypes.TEXT("long"),
    allowNull: true,
  },
  sub_category_thumbnails: {
    type: DataTypes.TEXT("long"),
    allowNull: true,
  },
  max_installments: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  status: {
    type: DataTypes.ENUM("Draft", "Published"),
    allowNull: false,
    defaultValue: "Published",
  },
  is_bundle: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  },
}, {
  tableName: "courses",
  timestamps: false,
});

export default Course;
