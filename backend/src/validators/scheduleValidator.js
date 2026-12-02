const { body, param, query } = require('express-validator');

const LESSON_TYPES = [
  'lecture',
  'practical',
  'laboratory',
  'seminar',
  'other',
];

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/;

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const isValidDate = (value) => {
  if (
    typeof value !== 'string' ||
    !DATE_REGEX.test(value)
  ) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
};

const scheduleFieldsValidator = (isUpdate = false) => {
  const optional = (validator) =>
    isUpdate ? validator.optional() : validator;

  return [
    optional(body('title'))
      .isString()
      .withMessage('Назва має бути текстом')
      .trim()
      .notEmpty()
      .withMessage('Назва заняття обов’язкова')
      .isLength({ max: 200 })
      .withMessage('Назва не може перевищувати 200 символів'),

    body('subjectId')
      .optional({ values: 'null' })
      .isUUID()
      .withMessage('Некоректний ідентифікатор дисципліни'),

    body('dayOfWeek')
      .optional({ values: 'null' })
      .isInt({ min: 1, max: 7 })
      .withMessage('День тижня має бути від 1 до 7')
      .toInt(),

    body('lessonDate')
      .optional({ values: 'null' })
      .custom(isValidDate)
      .withMessage('Дата заняття має бути у форматі YYYY-MM-DD'),

    optional(body('startTime'))
      .matches(TIME_REGEX)
      .withMessage('Некоректний час початку'),

    optional(body('endTime'))
      .matches(TIME_REGEX)
      .withMessage('Некоректний час завершення'),

    body().custom((data) => {
      if (
        data.startTime &&
        data.endTime &&
        data.startTime >= data.endTime
      ) {
        throw new Error(
          'Час завершення має бути пізніше часу початку'
        );
      }

      return true;
    }),

    optional(body('lessonType'))
      .isIn(LESSON_TYPES)
      .withMessage('Некоректний тип заняття'),

    body('teacher')
      .optional({ values: 'null' })
      .isString()
      .isLength({ max: 150 })
      .withMessage('Некоректне ім’я викладача'),

    body('location')
      .optional({ values: 'null' })
      .isString()
      .isLength({ max: 255 })
      .withMessage('Некоректне місце проведення'),

    optional(body('semesterStart'))
      .custom(isValidDate)
      .withMessage('Некоректна дата початку семестру'),

    optional(body('semesterEnd'))
      .custom(isValidDate)
      .withMessage('Некоректна дата завершення семестру'),

    body().custom((data) => {
      if (!isUpdate) {
        if (
          data.dayOfWeek == null &&
          !data.lessonDate
        ) {
          throw new Error(
            'Необхідно вказати день тижня або дату заняття'
          );
        }
      }

      if (
        data.semesterStart &&
        data.semesterEnd &&
        data.semesterStart >= data.semesterEnd
      ) {
        throw new Error(
          'Дата завершення семестру має бути пізніше дати початку'
        );
      }

      return true;
    }),
  ];
};

const createScheduleValidator = [
  ...scheduleFieldsValidator(false),
];

const updateScheduleValidator = [
  param('id')
    .isUUID()
    .withMessage('Некоректний ID заняття'),

  ...scheduleFieldsValidator(true),
];

const getScheduleValidator = [
  query('dayOfWeek')
    .optional()
    .isInt({ min: 1, max: 7 })
    .withMessage('Некоректний день тижня')
    .toInt(),

  query('subjectId')
    .optional()
    .isUUID()
    .withMessage('Некоректний ID дисципліни'),
];

module.exports = {
  createScheduleValidator,
  updateScheduleValidator,
  getScheduleValidator,
};
