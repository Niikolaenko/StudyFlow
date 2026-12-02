
const { body } = require('express-validator');

const TASK_TYPES = [
  'laboratory',
  'practical',
  'coursework',
  'test',
  'credit',
  'other',
];

const TASK_PRIORITIES = [
  'high',
  'medium',
  'low',
];

const TASK_STATUSES = [
  'planned',
  'in_progress',
  'completed',
  'submitted',
  'overdue',
];

const optionalNullable = (field) =>
  body(field).optional({ values: 'null' });

const titleValidator = (required = false) => {
  const validator = body('title');

  if (!required) {
    validator.optional();
  }

  return validator
    .isString()
    .withMessage('Назва повинна бути текстом')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Вкажи назву завдання')
    .bail()
    .isLength({ max: 200 })
    .withMessage('Назва не може перевищувати 200 символів');
};

const subjectValidator = optionalNullable('subjectId')
  .isUUID()
  .withMessage('Некоректний ID дисципліни');

const taskTypeValidator = body('taskType')
  .optional()
  .isIn(TASK_TYPES)
  .withMessage('Некоректний тип завдання');

const descriptionValidator = optionalNullable('description')
  .isString()
  .withMessage('Опис повинен бути текстом')
  .bail()
  .trim()
  .isLength({ max: 5000 })
  .withMessage('Опис не може перевищувати 5000 символів');

const deadlineValidator = optionalNullable('deadline')
  .isISO8601({ strict: true, strictSeparator: true })
  .withMessage('Дедлайн повинен бути у форматі ISO 8601');

const priorityValidator = body('priority')
  .optional()
  .isIn(TASK_PRIORITIES)
  .withMessage('Некоректний пріоритет');

const statusValidator = body('status')
  .optional()
  .isIn(TASK_STATUSES)
  .withMessage('Некоректний статус');

const materialsUrlValidator = optionalNullable('materialsUrl')
  .trim()
  .isURL({
    protocols: ['http', 'https'],
    require_protocol: true,
  })
  .withMessage('Посилання повинно починатися з http:// або https://')
  .bail()
  .isLength({ max: 2048 })
  .withMessage('Посилання не може перевищувати 2048 символів');

const createTaskValidator = [
  titleValidator(true),
  subjectValidator,
  taskTypeValidator,
  descriptionValidator,
  deadlineValidator,
  priorityValidator,
  statusValidator,
  materialsUrlValidator,
];

const updateTaskValidator = [
  titleValidator(),
  subjectValidator,
  taskTypeValidator,
  descriptionValidator,
  deadlineValidator,
  priorityValidator,
  statusValidator,
  materialsUrlValidator,
];

module.exports = {
  createTaskValidator,
  updateTaskValidator,
};
