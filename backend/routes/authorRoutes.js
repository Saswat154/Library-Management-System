const express = require('express');
const authorController = require('../controllers/authorController');
const { authenticate, requireAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', authenticate, authorController.getAuthors);
router.post('/', authenticate, requireAdmin, authorController.createAuthor);
router.put('/:id', authenticate, requireAdmin, authorController.updateAuthor);
router.delete('/:id', authenticate, requireAdmin, authorController.deleteAuthor);

module.exports = router;
