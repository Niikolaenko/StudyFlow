const { Task, Subject } = require('../models');

const getUserId = (req) => req.user.id;

const handleError = (res, error) => {
  console.error('Task controller error:', error);

  return res.status(500).json({
    success: false,
    message: 'Внутрішня помилка сервера',
  });
};

const getAll = async (req, res) => {
  try {
    const tasks = await Task.findAll({
      where: {
        userId: getUserId(req),
      },
      include: [
        {
          model: Subject,
          as: 'subject',
          attributes: ['id', 'name', 'color'],
          required: false,
        },
      ],
      order: [
        ['deadline', 'ASC'],
        ['createdAt', 'DESC'],
      ],
    });

    return res.status(200).json({
      success: true,
      data: tasks,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

const getById = async (req, res) => {
  try {
    const task = await Task.findOne({
      where: {
        id: req.params.id,
        userId: getUserId(req),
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

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Завдання не знайдено',
      });
    }

    return res.status(200).json({
      success: true,
      data: task,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

const create = async (req, res) => {
  try {
    const {
      subjectId,
      title,
      taskType,
      description,
      deadline,
      priority,
      status,
      materialsUrl,
    } = req.body;

    if (subjectId) {
      const subject = await Subject.findOne({
        where: {
          id: subjectId,
          userId: getUserId(req),
        },
      });

      if (!subject) {
        return res.status(400).json({
          success: false,
          message: 'Обрану дисципліну не знайдено',
        });
      }
    }

    const task = await Task.create({
      userId: getUserId(req),
      subjectId: subjectId || null,
      title,
      taskType,
      description,
      deadline,
      priority,
      status,
      materialsUrl,
    });

    const createdTask = await Task.findByPk(task.id, {
      include: [
        {
          model: Subject,
          as: 'subject',
          attributes: ['id', 'name', 'color'],
          required: false,
        },
      ],
    });

    return res.status(201).json({
      success: true,
      message: 'Завдання успішно створено',
      data: createdTask,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

const update = async (req, res) => {
  try {
    const task = await Task.findOne({
      where: {
        id: req.params.id,
        userId: getUserId(req),
      },
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Завдання не знайдено',
      });
    }

    const allowedFields = [
      'subjectId',
      'title',
      'taskType',
      'description',
      'deadline',
      'priority',
      'status',
      'materialsUrl',
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updates[field] = req.body[field];
      }
    }

    if (updates.subjectId) {
      const subject = await Subject.findOne({
        where: {
          id: updates.subjectId,
          userId: getUserId(req),
        },
      });

      if (!subject) {
        return res.status(400).json({
          success: false,
          message: 'Обрану дисципліну не знайдено',
        });
      }
    }

    await task.update(updates);

    const updatedTask = await Task.findByPk(task.id, {
      include: [
        {
          model: Subject,
          as: 'subject',
          attributes: ['id', 'name', 'color'],
          required: false,
        },
      ],
    });

    return res.status(200).json({
      success: true,
      message: 'Завдання успішно оновлено',
      data: updatedTask,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

const remove = async (req, res) => {
  try {
    const task = await Task.findOne({
      where: {
        id: req.params.id,
        userId: getUserId(req),
      },
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Завдання не знайдено',
      });
    }

    await task.destroy();

    return res.status(200).json({
      success: true,
      message: 'Завдання успішно видалено',
    });
  } catch (error) {
    return handleError(res, error);
  }
};

module.exports = {
  getAll,
  getById,
  create,
  update,
  delete: remove,
};
