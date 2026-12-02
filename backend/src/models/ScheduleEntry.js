const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const ScheduleEntry = sequelize.define(
  'ScheduleEntry',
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

    // День тижня для регулярних занять (1–7)
    dayOfWeek: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'day_of_week',
      validate: {
        min: 1,
        max: 7,
        isInt: true,
      },
    },

    // Конкретна дата заняття, наприклад із CIST
    lessonDate: {
      type: DataTypes.DATEONLY,
      allowNull: true,
      field: 'lesson_date',
    },

    startTime: {
      type: DataTypes.TIME,
      allowNull: false,
      field: 'start_time',
    },

    endTime: {
      type: DataTypes.TIME,
      allowNull: false,
      field: 'end_time',
    },

    lessonType: {
      type: DataTypes.ENUM(
        'lecture',
        'practical',
        'laboratory',
        'seminar',
        'other'
      ),
      allowNull: false,
      defaultValue: 'other',
      field: 'lesson_type',
    },

    teacher: {
      type: DataTypes.STRING(150),
      allowNull: true,
    },

    location: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },

    semesterStart: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      field: 'semester_start',
    },

    semesterEnd: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      field: 'semester_end',
      validate: {
        isAfterStart(value) {
          if (
            this.semesterStart &&
            value <= this.semesterStart
          ) {
            throw new Error(
              'Дата завершення семестру має бути пізніше дати початку'
            );
          }
        },
      },
    },
  },
  {
    tableName: 'schedule_entries',
    timestamps: true,
    underscored: true,

    validate: {
      // Заняття повинно мати конкретну дату
      // або день тижня для повторення
      hasScheduleDate() {
        if (
          this.dayOfWeek == null &&
          !this.lessonDate
        ) {
          throw new Error(
            'Необхідно вказати дату заняття або день тижня'
          );
        }
      },
    },
  }
);

module.exports = ScheduleEntry;
