import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize.js";

const Accreditation = sequelize.define("accreditation", {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  image: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
}, {
  tableName: 'accreditations',
  timestamps: true,
  underscored: true,
});

export default Accreditation;
