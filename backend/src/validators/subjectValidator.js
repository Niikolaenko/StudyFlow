const { body } = require('express-validator');

const createSubjectValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Назва дисципліни обов’язкова')
    .isLength({ max: 150 })
    .withMessage('Назва не може перевищувати 150 символів'),

  body('color')
    .optional()
    .matches(/^#[0-9A-Fa-f]{6}$/)
    .withMessage('Некоректний формат кольору'),

  body('requiredWorkCount')
    .optional({ nullable: true })
    .isInt({ min: 0 })
    .withMessage('Кількість робіт повинна бути цілим невід’ємним числом')
    .toInt(),
];

const updateSubjectValidator = [
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Назва не може бути порожньою')
    .isLength({ max: 150 })
    .withMessage('Назва не може перевищувати 150 символів'),

  body('color')
    .optional()
    .matches(/^#[0-9A-Fa-f]{6}$/)
    .withMessage('Некоректний формат кольору'),

  body('requiredWorkCount')
    .optional({ nullable: true })
    .isInt({ min: 0 })
    .withMessage('Кількість робіт повинна бути цілим невід’ємним числом')
    .toInt(),
];

module.exports = {
  createSubjectValidator,
  updateSubjectValidator,
};
