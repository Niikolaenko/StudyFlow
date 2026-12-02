const express = require('express');

const subjectController = require('../controllers/subjectController');

const {
  createSubjectValidator,
  updateSubjectValidator,
} = require('../validators/subjectValidator');

const validateRequest = require('../middlewares/validateRequest');
const requireAuth = require('../middlewares/requireAuth');

const router = express.Router();

// Create subject
router.post(
  '/',
  requireAuth,
  createSubjectValidator,
  validateRequest,
  subjectController.create
);

// Get all subjects
router.get(
  '/',
  requireAuth,
  subjectController.getAll
);

// Get subject by ID
router.get(
  '/:id',
  requireAuth,
  subjectController.getById
);

// Update subject
router.put(
  '/:id',
  requireAuth,
  updateSubjectValidator,
  validateRequest,
  subjectController.update
);

// Delete subject
router.delete(
  '/:id',
  requireAuth,
  subjectController.delete
);

module.exports = router;
