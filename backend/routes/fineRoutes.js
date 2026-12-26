const express = require('express');
const fineController = require('../controllers/fineController');
const { authenticate, requireAdmin, requireStudent } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', authenticate, requireAdmin, fineController.getFines);
router.get('/my', authenticate, requireStudent, fineController.getMyFines);
router.get('/:id', authenticate, fineController.getFineById);

module.exports = router;
