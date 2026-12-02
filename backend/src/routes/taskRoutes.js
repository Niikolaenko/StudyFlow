const express = require('express');

const taskController = require('../controllers/taskController');

const {
  createTaskValidator,
  updateTaskValidator,
} = require('../validators/taskValidator');

const validateRequest = require('../middlewares/validateRequest');
const requireAuth = require('../middlewares/requireAuth');

const router = express.Router();

// Get all tasks
router.get(
  '/',
  requireAuth,
  taskController.getAll
);

// Get task by ID
router.get(
  '/:id',
  requireAuth,
  taskController.getById
);

// Create task
router.post(
  '/',
  requireAuth,
  createTaskValidator,
  validateRequest,
  taskController.create
);

// Update task
router.put(
  '/:id',
  requireAuth,
  updateTaskValidator,
  validateRequest,
  taskController.update
);

// Delete task
router.delete(
  '/:id',
  requireAuth,
  taskController.delete
);

module.exports = router;
