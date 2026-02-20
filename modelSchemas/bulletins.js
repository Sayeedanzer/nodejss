import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize.js";

const Bulletin = sequelize.define(
  "bulletins",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    link: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
  },
  {
    tableName: "bulletins",
    timestamps: true,
    underscored: true, // uses created_at / updated_at
  }
);

export default Bulletin;
