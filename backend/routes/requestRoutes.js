const express = require('express');
const requestController = require('../controllers/requestController');
const { authenticate, requireAdmin, requireStudent } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', authenticate, requireStudent, requestController.createRequest);
router.get('/', authenticate, requireAdmin, requestController.getAllRequests);
router.get('/my', authenticate, requireStudent, requestController.getMyRequests);
router.patch('/:id/approve', authenticate, requireAdmin, requestController.approveRequest);
router.patch('/:id/reject', authenticate, requireAdmin, requestController.rejectRequest);
router.patch('/:id/cancel', authenticate, requireStudent, requestController.cancelRequest);

module.exports = router;
