
const { Subject, Task } = require('../models');

class SubjectService {
  // Create a new subject
  async create(userId, data) {
    const subject = await Subject.create({
      userId,
      name: data.name,
      color: data.color || '#6C5CE7',
      requiredWorkCount: data.requiredWorkCount ?? null,
    });

    return subject;
  }

  // Get all subjects belonging to a user
  async getAll(userId) {
    return Subject.findAll({
      where: { userId },
      include: [
        {
          model: Task,
          as: 'tasks',
          attributes: ['id', 'title', 'status', 'taskType'],
        },
      ],
      order: [['createdAt', 'DESC']],
    });
  }

  // Get one subject
  async getById(userId, subjectId) {
    const subject = await Subject.findOne({
      where: {
        id: subjectId,
        userId,
      },
    });

    if (!subject) {
      const error = new Error('Дисципліну не знайдено');
      error.statusCode = 404;
      throw error;
    }

    return subject;
  }

  // Update a subject
  async update(userId, subjectId, data) {
    const subject = await this.getById(userId, subjectId);

    const allowedFields = [
      'name',
      'color',
      'requiredWorkCount',
    ];

    for (const field of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(data, field)) {
        subject[field] = data[field];
      }
    }

    await subject.save();

    return subject;
  }

  // Delete a subject
  async delete(userId, subjectId) {
    const subject = await this.getById(userId, subjectId);

    const linkedTasks = await Task.count({
      where: { userId, subjectId },
    });

    if (linkedTasks > 0) {
      const error = new Error(
        `Неможливо видалити дисципліну: до неї прив’язано ${linkedTasks} завдань. Спочатку видали або перенеси ці завдання.`
      );
      error.statusCode = 409;
      throw error;
    }

    await subject.destroy();

    return {
      message: 'Дисципліну успішно видалено',
    };
  }
}

module.exports = new SubjectService();
