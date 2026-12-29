const express = require('express');
const { body } = require('express-validator');
const { requireAdmin } = require('../middleware/auth');
const { uploadProductImages } = require('../middleware/upload');
const { handleValidation } = require('../middleware/validate');
const adminController = require('../controllers/adminController');
const categoryController = require('../controllers/categoryController');
const productController = require('../controllers/productController');
const enquiryController = require('../controllers/enquiryController');
const feedbackController = require('../controllers/feedbackController');
const settingsController = require('../controllers/settingsController');

const router = express.Router();

router.use(requireAdmin);

// Dashboard
router.get('/dashboard', adminController.getDashboard);

// Categories CRUD
router.get('/categories', categoryController.listCategories);
router.post(
  '/categories',
  [
    body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Category name must be 2-80 characters.'),
    body('description').optional().trim().isLength({ max: 500 }),
    body('sort_order').optional().isInt({ min: 0, max: 999 }),
  ],
  handleValidation,
  categoryController.createCategory
);
router.put(
  '/categories/:id',
  [
    body('name').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Category name must be 2-80 characters.'),
    body('description').optional().trim().isLength({ max: 500 }),
    body('sort_order').optional().isInt({ min: 0, max: 999 }),
  ],
  handleValidation,
  categoryController.updateCategory
);
router.delete('/categories/:id', categoryController.deleteCategory);

// Products CRUD + Images
router.get('/products', productController.listProducts);
router.post(
  '/products',
  uploadProductImages.array('images', 6),
  [
    body('category_id').isInt({ min: 1 }).withMessage('Category is required.'),
    body('name').trim().isLength({ min: 2, max: 140 }).withMessage('Product name is required.'),
    body('sku').trim().isLength({ min: 2, max: 40 }).withMessage('SKU is required.'),
    body('price').isFloat({ min: 0 }).withMessage('Price must be a valid non-negative number.'),
    body('unit').trim().isLength({ min: 1, max: 40 }).withMessage('Unit is required.'),
    body('stock_status')
      .optional()
      .isIn(['In Stock', 'Low Stock', 'Made to Order', 'Out of Stock'])
      .withMessage('Invalid stock status.'),
  ],
  handleValidation,
  productController.createProduct
);
router.put(
  '/products/:id',
  [
    body('category_id').optional().isInt({ min: 1 }),
    body('name').optional().trim().isLength({ min: 2, max: 140 }),
    body('sku').optional().trim().isLength({ min: 2, max: 40 }),
    body('price').optional().isFloat({ min: 0 }),
    body('stock_status').optional().isIn(['In Stock', 'Low Stock', 'Made to Order', 'Out of Stock']),
  ],
  handleValidation,
  productController.updateProduct
);
router.delete('/products/:id', productController.deleteProduct);
router.post('/products/:id/images', uploadProductImages.array('images', 6), productController.uploadImages);
router.delete('/products/:id/images/:imageId', productController.deleteImage);
router.put('/products/:id/images/:imageId/primary', productController.setPrimaryImage);

// Customers
router.get('/customers', adminController.listCustomers);
router.get('/customers/:id', adminController.getCustomerDetail);

// Enquiries
router.get('/enquiries', enquiryController.listAllEnquiries);
router.get('/enquiries/:id', enquiryController.getEnquiryAdmin);
router.post(
  '/enquiries/:id/reply',
  [
    body('message').trim().isLength({ min: 2, max: 2000 }).withMessage('Reply message is required.'),
    body('quoted_price').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('Quoted price must be valid.'),
    body('status').optional().isIn(enquiryController.VALID_STATUSES).withMessage('Invalid status.'),
  ],
  handleValidation,
  enquiryController.replyEnquiry
);
router.patch(
  '/enquiries/:id/status',
  [body('status').isIn(enquiryController.VALID_STATUSES).withMessage('Invalid status.')],
  handleValidation,
  enquiryController.updateEnquiryStatus
);

// Feedback moderation
router.get('/feedback', feedbackController.listAllFeedback);
router.patch('/feedback/:id', feedbackController.moderateFeedback);
router.delete('/feedback/:id', feedbackController.deleteFeedback);

// Settings
router.get('/settings', settingsController.getAdminSettings);
router.put('/settings', settingsController.updateSettings);

module.exports = router;
