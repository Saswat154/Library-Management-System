const express = require('express');
const dashboardController = require('../controllers/dashboardController');
const { authenticate, requireAdmin, requireStudent } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/admin', authenticate, requireAdmin, dashboardController.getAdminDashboard);
router.get('/student', authenticate, requireStudent, dashboardController.getStudentDashboard);

module.exports = router;
