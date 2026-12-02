
const express = require('express');

const scheduleController = require('../controllers/scheduleController');

const {
  createScheduleValidator,
  updateScheduleValidator,
} = require('../validators/scheduleValidator');

const validateRequest = require('../middlewares/validateRequest');
const requireAuth = require('../middlewares/requireAuth');

const router = express.Router();

// Create schedule entry
router.post(
  '/',
  requireAuth,
  createScheduleValidator,
  validateRequest,
  scheduleController.create
);

// Get all schedule entries
router.get(
  '/',
  requireAuth,
  scheduleController.getAll
);

// Delete all schedule entries
// IMPORTANT: This route must be before '/:id'.
router.delete(
  '/clear',
  requireAuth,
  scheduleController.clearAll
);

// Get schedule entry by ID
router.get(
  '/:id',
  requireAuth,
  scheduleController.getById
);

// Update schedule entry
router.put(
  '/:id',
  requireAuth,
  updateScheduleValidator,
  validateRequest,
  scheduleController.update
);

// Delete one schedule entry
router.delete(
  '/:id',
  requireAuth,
  scheduleController.delete
);

module.exports = router;
