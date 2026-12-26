const express = require('express');
const returnController = require('../controllers/returnController');
const { authenticate, requireAdmin, requireStudent } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', authenticate, requireAdmin, returnController.returnBook);
router.get('/', authenticate, requireAdmin, returnController.getReturns);
router.get('/my', authenticate, requireStudent, returnController.getMyReturns);

module.exports = router;
