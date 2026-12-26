const express = require('express');
const paymentController = require('../controllers/paymentController');
const { authenticate, requireAdmin, requireStudent } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', authenticate, requireAdmin, paymentController.recordPayment);
router.get('/', authenticate, requireAdmin, paymentController.getPayments);
router.get('/my', authenticate, requireStudent, paymentController.getMyPayments);

module.exports = router;
