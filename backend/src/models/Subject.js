const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Subject = sequelize.define(
  'Subject',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },

    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'user_id',
    },

    name: {
      type: DataTypes.STRING(150),
      allowNull: false,
      validate: {
        notEmpty: true,
        len: [1, 150],
      },
    },

    color: {
      type: DataTypes.STRING(7),
      allowNull: false,
      defaultValue: '#6C5CE7',
      validate: {
        is: /^#[0-9A-Fa-f]{6}$/,
      },
    },

    requiredWorkCount: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'required_work_count',
      validate: {
        min: 0,
      },
    },
  },
  {
    tableName: 'subjects',
    timestamps: true,
    underscored: true,
  }
);

module.exports = Subject;
