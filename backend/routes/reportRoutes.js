const express = require('express');
const reportController = require('../controllers/reportController');
const { authenticate, requireAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/books/pdf', authenticate, requireAdmin, reportController.booksPdf);
router.get('/students/pdf', authenticate, requireAdmin, reportController.studentsPdf);
router.get('/issues/pdf', authenticate, requireAdmin, reportController.issuesPdf);
router.get('/overdue/pdf', authenticate, requireAdmin, reportController.overduePdf);
router.get('/fines/pdf', authenticate, requireAdmin, reportController.finesPdf);

router.get('/books/excel', authenticate, requireAdmin, reportController.booksExcel);
router.get('/students/excel', authenticate, requireAdmin, reportController.studentsExcel);
router.get('/issues/excel', authenticate, requireAdmin, reportController.issuesExcel);

module.exports = router;
