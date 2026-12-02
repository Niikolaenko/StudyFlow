const express = require('express');
const multer = require('multer');

const requireAuth = require('../middlewares/requireAuth');
const scheduleImportController = require(
  '../controllers/scheduleImportController'
);

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },

  fileFilter: (req, file, callback) => {
    const filename = file.originalname.toLowerCase();

    if (!filename.endsWith('.xls')) {
      const error = new Error(
        'Підтримуються лише файли CIST у форматі .xls'
      );

      error.status = 400;
      return callback(error);
    }

    callback(null, true);
  },
});

// Попередній перегляд файлу CIST
router.post(
  '/preview',
  requireAuth,
  (req, res, next) => {
    upload.single('file')(req, res, (error) => {
      if (error) {
        return res.status(400).json({
          success: false,
          message:
            error.code === 'LIMIT_FILE_SIZE'
              ? 'Файл перевищує допустимий розмір 5 МБ'
              : error.message,
        });
      }

      next();
    });
  },
  scheduleImportController.preview
);

// Підтвердження імпорту вибраних занять
router.post(
  '/confirm',
  requireAuth,
  scheduleImportController.importLessons
);

module.exports = router;
