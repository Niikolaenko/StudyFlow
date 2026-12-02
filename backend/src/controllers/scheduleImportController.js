const cistParserService = require(
  '../services/cistParserService'
);

const scheduleService = require(
  '../services/scheduleService'
);

class ScheduleImportController {
  // Попередній перегляд файлу CIST
  async preview(req, res, next) {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'Файл розкладу не завантажено',
        });
      }

      const result = cistParserService.parse(
        req.file.buffer
      );

      return res.status(200).json({
        success: true,
        message: 'Розклад успішно розпізнано',
        data: {
          filename: req.file.originalname,
          total: result.total,
          lessons: result.lessons,
        },
      });
    } catch (error) {
      const status =
        error.status >= 400 && error.status < 500
          ? error.status
          : 400;

      return res.status(status).json({
        success: false,
        message: 'Не вдалося обробити файл розкладу',
      });
    }
  }

  // Підтвердження та збереження вибраних занять
  async importLessons(req, res, next) {
    try {
      const userId = req.user.id;
      const { lessons } = req.body;

      const result = await scheduleService.importLessons(
        userId,
        lessons
      );

      return res.status(200).json({
        success: true,
        message: 'Імпорт розкладу завершено',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new ScheduleImportController();
