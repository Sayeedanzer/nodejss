import { DataTypes } from 'sequelize';
import sequelize from '../config/sequelize.js';

const Images = sequelize.define('images', {
  id: {
    type: DataTypes.BIGINT.UNSIGNED,
    autoIncrement: true,
    primaryKey: true,
  },
  image: {
    type: DataTypes.STRING,
    allowNull: false,
  },
}, {
  timestamps: true, // ✅ Enable createdAt and updatedAt
  createdAt: 'createdAt', // Optional: override if your DB uses different names
  updatedAt: 'updatedAt',
});

export default Images;
