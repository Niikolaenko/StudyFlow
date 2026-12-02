const {
  ValidationError,
  UniqueConstraintError,
} = require('sequelize');

const errorHandler = (err, req, res, next) => {
  console.error('API Error:', err);

  // Duplicate values
  if (err instanceof UniqueConstraintError) {
    return res.status(409).json({
      success: false,
      message: 'Такий запис уже існує',
    });
  }

  // Sequelize validation errors
  if (err instanceof ValidationError) {
    return res.status(400).json({
      success: false,
      message: 'Помилка перевірки даних',
      errors: err.errors.map((error) => ({
        field: error.path,
        message: error.message,
      })),
    });
  }

  const statusCode = err.statusCode || 500;

  return res.status(statusCode).json({
    success: false,
    message:
      statusCode === 500
        ? 'Внутрішня помилка сервера'
        : err.message,
  });
};

module.exports = errorHandler;
