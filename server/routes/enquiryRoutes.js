const express = require('express');
const { body } = require('express-validator');
const enquiryController = require('../controllers/enquiryController');
const { requireCustomer } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();

router.use(requireCustomer);

router.post(
  '/',
  [
    body('type').isIn(['quotation', 'bulk_order', 'custom_size']).withMessage('Invalid enquiry type.'),
    body('customer_name').optional().trim().isLength({ min: 2, max: 100 }),
    body('customer_phone').optional().trim().isLength({ min: 8, max: 20 }),
    body('customer_email').optional().trim().isEmail().withMessage('Valid email is required.'),
    body('delivery_location').optional().trim().isLength({ max: 250 }),
    body('required_date').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid required date.'),
    body('message').optional().trim().isLength({ max: 2000 }),
    body('items').optional().isArray({ max: 30 }),
  ],
  handleValidation,
  enquiryController.createEnquiry
);

router.get('/mine', enquiryController.listMyEnquiries);
router.get('/mine/:id', enquiryController.getMyEnquiryById);

module.exports = router;
