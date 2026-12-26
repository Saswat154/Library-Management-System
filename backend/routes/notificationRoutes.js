const express = require('express');
const notificationController = require('../controllers/notificationController');
const { authenticate, requireAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', authenticate, notificationController.getNotifications);
router.patch('/:id/read', authenticate, notificationController.markAsRead);
router.get('/logs', authenticate, requireAdmin, notificationController.getActivityLogs);
router.get('/settings', authenticate, requireAdmin, notificationController.getSettings);
router.put('/settings', authenticate, requireAdmin, notificationController.updateSettings);

module.exports = router;
