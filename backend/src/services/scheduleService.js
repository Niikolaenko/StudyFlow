
const {
  Op,
  UniqueConstraintError,
} = require('sequelize');

const {
  ScheduleEntry,
  Subject,
} = require('../models');

const sequelize = require('../config/database');

const LESSON_TYPES = new Set([
  'lecture',
  'practical',
  'laboratory',
  'seminar',
  'other',
]);

const MAX_IMPORT_LESSONS = 500;

class ScheduleService {
  createError(message, status = 400) {
    const error = new Error(message);
    error.status = status;
    return error;
  }

  async validateSubject(userId, subjectId) {
    if (subjectId == null) {
      return;
    }

    const subject = await Subject.findOne({
      where: {
        id: subjectId,
        userId,
      },
    });

    if (!subject) {
      throw this.createError(
        'Дисципліну не знайдено або вона вам не належить',
        404
      );
    }
  }

  validateSchedule(data) {
    const {
      dayOfWeek,
      lessonDate,
      startTime,
      endTime,
      semesterStart,
      semesterEnd,
    } = data;

    const hasDay = dayOfWeek != null;
    const hasDate = lessonDate != null;

    if (hasDay === hasDate) {
      throw this.createError(
        'Вкажіть або день тижня, або конкретну дату заняття'
      );
    }

    if (startTime >= endTime) {
      throw this.createError(
        'Час завершення має бути пізніше часу початку'
      );
    }

    if (semesterStart >= semesterEnd) {
      throw this.createError(
        'Дата завершення семестру має бути пізніше дати початку'
      );
    }

    if (
      hasDate &&
      (lessonDate < semesterStart ||
        lessonDate > semesterEnd)
    ) {
      throw this.createError(
        'Дата заняття має входити до періоду семестру'
      );
    }
  }

  async create(userId, data) {
    await this.validateSubject(userId, data.subjectId);

    const entryData = {
      userId,
      subjectId: data.subjectId ?? null,
      title: data.title,
      dayOfWeek: data.dayOfWeek ?? null,
      lessonDate: data.lessonDate ?? null,
      startTime: data.startTime,
      endTime: data.endTime,
      lessonType: data.lessonType ?? 'other',
      teacher: data.teacher ?? null,
      location: data.location ?? null,
      semesterStart: data.semesterStart,
      semesterEnd: data.semesterEnd,
    };

    this.validateSchedule(entryData);

    return ScheduleEntry.create(entryData);
  }

  // Get all schedule entries
  async getAll(userId, filters = {}) {
    const where = { userId };

    if (filters.dayOfWeek != null) {
      where.dayOfWeek = filters.dayOfWeek;
    }

    if (filters.subjectId) {
      where.subjectId = filters.subjectId;
    }

    if (filters.lessonDate) {
      where.lessonDate = filters.lessonDate;
    }

    if (filters.dateFrom || filters.dateTo) {
      where.lessonDate = {
        ...(filters.dateFrom
          ? { [Op.gte]: filters.dateFrom }
          : {}),
        ...(filters.dateTo
          ? { [Op.lte]: filters.dateTo }
          : {}),
      };
    }

    return ScheduleEntry.findAll({
      where,
      include: [
        {
          model: Subject,
          as: 'subject',
          attributes: ['id', 'name', 'color'],
          required: false,
        },
      ],
      order: [
        ['lessonDate', 'ASC'],
        ['dayOfWeek', 'ASC'],
        ['startTime', 'ASC'],
      ],
    });
  }

  // Get schedule entry by ID
  async getById(userId, entryId) {
    const entry = await ScheduleEntry.findOne({
      where: {
        id: entryId,
        userId,
      },
      include: [
        {
          model: Subject,
          as: 'subject',
          attributes: ['id', 'name', 'color'],
          required: false,
        },
      ],
    });

    if (!entry) {
      throw this.createError(
        'Заняття не знайдено',
        404
      );
    }

    return entry;
  }

  // Update schedule entry
  async update(userId, entryId, data) {
    const entry = await this.getById(userId, entryId);

    if (
      Object.prototype.hasOwnProperty.call(
        data,
        'subjectId'
      )
    ) {
      await this.validateSubject(
        userId,
        data.subjectId
      );
    }

    const allowedFields = [
      'subjectId',
      'title',
      'dayOfWeek',
      'lessonDate',
      'startTime',
      'endTime',
      'lessonType',
      'teacher',
      'location',
      'semesterStart',
      'semesterEnd',
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (
        Object.prototype.hasOwnProperty.call(
          data,
          field
        )
      ) {
        updates[field] = data[field];
      }
    }

    const mergedData = {
      ...entry.get({ plain: true }),
      ...updates,
    };

    this.validateSchedule(mergedData);

    await entry.update(updates);

    return this.getById(userId, entryId);
  }

  // Delete one schedule entry
  async delete(userId, entryId) {
    const entry = await this.getById(
      userId,
      entryId
    );

    await entry.destroy();

    return {
      message: 'Заняття успішно видалено',
    };
  }

  // Delete all schedule entries for the current user
  async clearAll(userId) {
    const deletedCount = await ScheduleEntry.destroy({
      where: {
        userId,
      },
    });

    return {
      message: 'Розклад успішно очищено',
      deletedCount,
    };
  }

  // Перевірка календарної дати без автоматичного
  // виправлення некоректних значень JavaScript.
  isValidDate(value) {
    if (
      typeof value !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
      return false;
    }

    const date = new Date(`${value}T00:00:00Z`);

    return (
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    );
  }

  normalizeTime(value) {
    if (typeof value !== 'string') {
      throw this.createError(
        'Час заняття повинен бути рядком'
      );
    }

    const match = value.match(
      /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/
    );

    if (!match) {
      throw this.createError(
        'Некоректний формат часу заняття'
      );
    }

    return `${match[1]}:${match[2]}:${match[3] || '00'}`;
  }

  normalizeImportLesson(userId, lesson, index) {
    if (
      !lesson ||
      typeof lesson !== 'object' ||
      Array.isArray(lesson)
    ) {
      throw this.createError(
        `Заняття №${index + 1} має некоректний формат`
      );
    }

    const title =
      typeof lesson.title === 'string'
        ? lesson.title.trim()
        : '';

    if (!title || title.length > 200) {
      throw this.createError(
        `Некоректна назва заняття №${index + 1}`
      );
    }

    const lessonDate = lesson.lessonDate;
    const semesterStart = lesson.semesterStart;
    const semesterEnd = lesson.semesterEnd;

    if (
      !this.isValidDate(lessonDate) ||
      !this.isValidDate(semesterStart) ||
      !this.isValidDate(semesterEnd)
    ) {
      throw this.createError(
        `Некоректна дата заняття №${index + 1}`
      );
    }

    const lessonType = lesson.lessonType ?? 'other';

    if (!LESSON_TYPES.has(lessonType)) {
      throw this.createError(
        `Некоректний тип заняття №${index + 1}`
      );
    }

    const subjectId = lesson.subjectId ?? null;

    if (
      subjectId !== null &&
      (
        typeof subjectId !== 'string' ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
          subjectId
        )
      )
    ) {
      throw this.createError(
        `Некоректний ID дисципліни для заняття №${index + 1}`
      );
    }

    const teacher = lesson.teacher ?? null;
    const location = lesson.location ?? null;

    if (
      teacher !== null &&
      (
        typeof teacher !== 'string' ||
        teacher.length > 150
      )
    ) {
      throw this.createError(
        `Некоректне поле викладача для заняття №${index + 1}`
      );
    }

    if (
      location !== null &&
      (
        typeof location !== 'string' ||
        location.length > 255
      )
    ) {
      throw this.createError(
        `Некоректне місце проведення заняття №${index + 1}`
      );
    }

    const entryData = {
      userId,
      subjectId,
      title,
      dayOfWeek: null,
      lessonDate,
      startTime: this.normalizeTime(lesson.startTime),
      endTime: this.normalizeTime(lesson.endTime),
      lessonType,
      teacher: teacher?.trim() || null,
      location: location?.trim() || null,
      semesterStart,
      semesterEnd,
    };

    this.validateSchedule(entryData);

    return entryData;
  }

  getImportKey(lesson) {
    return JSON.stringify([
      lesson.userId,
      lesson.lessonDate,
      lesson.startTime,
      lesson.endTime,
      lesson.title,
      lesson.lessonType,
    ]);
  }

  async importLessons(userId, lessons) {
    if (
      !Array.isArray(lessons) ||
      lessons.length === 0
    ) {
      throw this.createError(
        'Передайте непорожній список занять'
      );
    }

    if (lessons.length > MAX_IMPORT_LESSONS) {
      throw this.createError(
        `За один імпорт дозволено не більше ${MAX_IMPORT_LESSONS} занять`
      );
    }

    // Спочатку перевіряємо всі записи.
    // Некоректний запис не повинен призводити
    // до часткового збереження імпорту.
    const normalizedLessons = lessons.map(
      (lesson, index) =>
        this.normalizeImportLesson(
          userId,
          lesson,
          index
        )
    );

    const subjectIds = [
      ...new Set(
        normalizedLessons
          .map((lesson) => lesson.subjectId)
          .filter(Boolean)
      ),
    ];

    return sequelize.transaction(async (transaction) => {
      // Перевіряємо належність усіх дисциплін
      // авторизованому користувачу.
      if (subjectIds.length > 0) {
        const ownedSubjects = await Subject.findAll({
          where: {
            id: { [Op.in]: subjectIds },
            userId,
          },
          attributes: ['id'],
          transaction,
        });

        const ownedIds = new Set(
          ownedSubjects.map((subject) => subject.id)
        );

        if (
          subjectIds.some((id) => !ownedIds.has(id))
        ) {
          throw this.createError(
            'Одна або декілька дисциплін не належать користувачу'
          );
        }
      }

      let created = 0;
      let skipped = 0;

      const processedKeys = new Set();

      for (const lesson of normalizedLessons) {
        const key = this.getImportKey(lesson);

        // Повтори всередині самого файлу.
        if (processedKeys.has(key)) {
          skipped += 1;
          continue;
        }

        processedKeys.add(key);

        const duplicateWhere = {
          userId,
          lessonDate: lesson.lessonDate,
          startTime: lesson.startTime,
          endTime: lesson.endTime,
          title: lesson.title,
          lessonType: lesson.lessonType,
        };

        // Унікальний індекс MySQL захищає також
        // від одночасних запитів на імпорт.
        const [, wasCreated] =
          await ScheduleEntry.findOrCreate({
            where: duplicateWhere,
            defaults: lesson,
            transaction,
          });

        if (wasCreated) {
          created += 1;
        } else {
          skipped += 1;
        }
      }

      return {
        total: normalizedLessons.length,
        created,
        skipped,
      };
    });
  }
}

module.exports = new ScheduleService();
