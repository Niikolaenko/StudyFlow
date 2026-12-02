
const scheduleService = require('../services/scheduleService');

class ScheduleController {
  // Create schedule entry
  async create(req, res, next) {
    try {
      const entry = await scheduleService.create(
        req.user.id,
        req.body
      );

      res.status(201).json({
        success: true,
        message: 'Заняття успішно додано до розкладу',
        data: entry,
      });
    } catch (error) {
      next(error);
    }
  }

  // Get all schedule entries
  async getAll(req, res, next) {
    try {
      const entries = await scheduleService.getAll(
        req.user.id,
        req.query
      );

      res.status(200).json({
        success: true,
        data: entries,
      });
    } catch (error) {
      next(error);
    }
  }

  // Get schedule entry by ID
  async getById(req, res, next) {
    try {
      const entry = await scheduleService.getById(
        req.user.id,
        req.params.id
      );

      res.status(200).json({
        success: true,
        data: entry,
      });
    } catch (error) {
      next(error);
    }
  }

  // Update schedule entry
  async update(req, res, next) {
    try {
      const entry = await scheduleService.update(
        req.user.id,
        req.params.id,
        req.body
      );

      res.status(200).json({
        success: true,
        message: 'Заняття успішно оновлено',
        data: entry,
      });
    } catch (error) {
      next(error);
    }
  }

  // Delete one schedule entry
  async delete(req, res, next) {
    try {
      const result = await scheduleService.delete(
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

  // Delete all schedule entries for current user
  async clearAll(req, res, next) {
    try {
      const result = await scheduleService.clearAll(
        req.user.id
      );

      res.status(200).json({
        success: true,
        message: result.message,
        data: {
          deletedCount: result.deletedCount,
        },
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new ScheduleController();
