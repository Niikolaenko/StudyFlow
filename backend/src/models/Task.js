const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Task = sequelize.define(
  'Task',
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

    subjectId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: 'subject_id',
    },

    title: {
      type: DataTypes.STRING(200),
      allowNull: false,
      validate: {
        notEmpty: true,
        len: [1, 200],
      },
    },

    taskType: {
      type: DataTypes.ENUM(
        'laboratory',
        'practical',
        'coursework',
        'test',
        'credit',
        'other'
      ),
      allowNull: false,
      defaultValue: 'other',
      field: 'task_type',
    },

    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    deadline: {
      type: DataTypes.DATE,
      allowNull: true,
    },

    priority: {
      type: DataTypes.ENUM('high', 'medium', 'low'),
      allowNull: false,
      defaultValue: 'medium',
    },

    status: {
      type: DataTypes.ENUM(
        'planned',
        'in_progress',
        'completed',
        'submitted',
        'overdue'
      ),
      allowNull: false,
      defaultValue: 'planned',
    },

    materialsUrl: {
      type: DataTypes.STRING(2048),
      allowNull: true,
      field: 'materials_url',
      validate: {
        isUrl: true,
      },
    },
  },
  {
    tableName: 'tasks',
    timestamps: true,
    underscored: true,
  }
);

module.exports = Task;
