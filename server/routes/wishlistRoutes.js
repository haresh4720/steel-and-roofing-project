const express = require('express');
const { body } = require('express-validator');
const wishlistController = require('../controllers/wishlistController');
const { requireCustomer } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();

router.use(requireCustomer);

router.get('/', wishlistController.getWishlist);
router.post(
  '/',
  [body('product_id').isInt({ min: 1 }).withMessage('Valid product_id is required.')],
  handleValidation,
  wishlistController.addToWishlist
);
router.delete('/:productId', wishlistController.removeFromWishlist);

module.exports = router;
