const express = require('express');
const { body } = require('express-validator');
const rateLimit = require('express-rate-limit');
const authController = require('../controllers/authController');
const { verifyToken, optionalAuth } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication attempts. Please wait a few minutes and try again.' },
});

router.post(
  '/register',
  authLimiter,
  [
    body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Full name must be between 2 and 100 characters.'),
    body('email').trim().isEmail().withMessage('Please enter a valid email address.'),
    body('phone').trim().matches(/^[0-9+\-\s]{8,16}$/).withMessage('Please enter a valid phone number.'),
    body('password').isLength({ min: 6, max: 100 }).withMessage('Password must be at least 6 characters long.'),
    body('company_name').optional().trim().isLength({ max: 120 }),
    body('address').optional().trim().isLength({ max: 300 }),
  ],
  handleValidation,
  authController.register
);

router.post(
  '/login',
  authLimiter,
  [
    body('email').trim().isEmail().withMessage('Please enter a valid email address.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  handleValidation,
  authController.login
);

router.post(
  '/admin/login',
  authLimiter,
  [
    body('email').trim().isEmail().withMessage('Please enter a valid admin email.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  handleValidation,
  authController.adminLogin
);

router.post('/logout', authController.logout);

router.get('/session', optionalAuth, authController.session);
router.get('/me', verifyToken, authController.me);

router.put(
  '/profile',
  verifyToken,
  [
    body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Full name must be between 2 and 100 characters.'),
    body('phone').trim().matches(/^[0-9+\-\s]{8,16}$/).withMessage('Please enter a valid phone number.'),
    body('company_name').optional().trim().isLength({ max: 120 }),
    body('address').optional().trim().isLength({ max: 300 }),
    body('new_password')
      .optional({ values: 'falsy' })
      .isLength({ min: 6, max: 100 })
      .withMessage('New password must be at least 6 characters long.'),
  ],
  handleValidation,
  authController.updateProfile
);

module.exports = router;
