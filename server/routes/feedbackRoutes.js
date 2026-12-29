const express = require('express');
const { body } = require('express-validator');
const feedbackController = require('../controllers/feedbackController');
const { requireCustomer } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();

router.get('/approved', feedbackController.listApprovedFeedback);

router.post(
  '/',
  requireCustomer,
  [
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5 stars.'),
    body('comment').trim().isLength({ min: 10, max: 1000 }).withMessage('Review must be at least 10 characters long.'),
    body('product_id').optional({ values: 'falsy' }).isInt({ min: 1 }),
    body('feedback_type').optional().isIn(['product', 'service']),
  ],
  handleValidation,
  feedbackController.submitFeedback
);

module.exports = router;
