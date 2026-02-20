import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize.js";

const SuccessStudent = sequelize.define(
  "success_students",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    image: {
      type: DataTypes.STRING(500),
      allowNull: false,
    },
    position_at: {
      type: DataTypes.STRING(255), // company name
      allowNull: false,
    },
    role: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
  },
  {
    tableName: "success_students",
    timestamps: true,
    underscored: true, // created_at / updated_at
  }
);

export default SuccessStudent;
