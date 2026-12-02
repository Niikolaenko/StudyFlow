const subjectService = require('../services/subjectService');

class SubjectController {
  // Create subject
  async create(req, res, next) {
    try {
      const subject = await subjectService.create(
        req.user.id,
        req.body
      );

      res.status(201).json({
        success: true,
        message: 'Дисципліну успішно створено',
        data: subject,
      });
    } catch (error) {
      next(error);
    }
  }

  // Get all subjects
  async getAll(req, res, next) {
    try {
      const subjects = await subjectService.getAll(
        req.user.id
      );

      res.status(200).json({
        success: true,
        data: subjects,
      });
    } catch (error) {
      next(error);
    }
  }

  // Get subject by ID
  async getById(req, res, next) {
    try {
      const subject = await subjectService.getById(
        req.user.id,
        req.params.id
      );

      res.status(200).json({
        success: true,
        data: subject,
      });
    } catch (error) {
      next(error);
    }
  }

  // Update subject
  async update(req, res, next) {
    try {
      const subject = await subjectService.update(
        req.user.id,
        req.params.id,
        req.body
      );

      res.status(200).json({
        success: true,
        message: 'Дисципліну успішно оновлено',
        data: subject,
      });
    } catch (error) {
      next(error);
    }
  }

  // Delete subject
  async delete(req, res, next) {
    try {
      const result = await subjectService.delete(
        req.user.id,
        req.params.id
      );

      res.status(200).json({
        success: true,
        message: result.message,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new SubjectController();
