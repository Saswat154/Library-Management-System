const express = require('express');
const issueController = require('../controllers/issueController');
const { authenticate, requireAdmin, requireStudent } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', authenticate, requireAdmin, issueController.issueBook);
router.get('/', authenticate, requireAdmin, issueController.getIssues);
router.get('/my', authenticate, requireStudent, issueController.getMyIssues);
router.get('/:id', authenticate, issueController.getIssueById);

module.exports = router;
