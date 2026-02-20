// ModelsSchema/collaboration_partners.schema.js

import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize.js";

const CollaborationPartner = sequelize.define("collaboration_partners", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  name: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  website_url: {
    type: DataTypes.STRING(512),
    allowNull: true,
  },
  image: {
    type: DataTypes.STRING(512),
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
  deleted_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
}, {
  tableName: "collaboration_partners",
  timestamps: false,
});

export default CollaborationPartner;
