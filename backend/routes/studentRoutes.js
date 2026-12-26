const express = require('express');
const studentController = require('../controllers/studentController');
const { authenticate, requireAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', authenticate, requireAdmin, studentController.getStudents);
router.get('/:id', authenticate, requireAdmin, studentController.getStudentById);
router.post('/', authenticate, requireAdmin, studentController.createStudent);
router.put('/:id', authenticate, requireAdmin, studentController.updateStudent);
router.patch('/:id/status', authenticate, requireAdmin, studentController.updateStudentStatus);

module.exports = router;
