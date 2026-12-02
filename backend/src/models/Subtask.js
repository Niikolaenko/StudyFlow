const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Subtask = sequelize.define(
  'Subtask',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },

    taskId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'task_id',
    },

    title: {
      type: DataTypes.STRING(200),
      allowNull: false,
      validate: {
        notEmpty: true,
        len: [1, 200],
      },
    },

    isCompleted: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: 'is_completed',
    },

    position: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
  },
  {
    tableName: 'subtasks',
    timestamps: true,
    underscored: true,
  }
);

module.exports = Subtask;
