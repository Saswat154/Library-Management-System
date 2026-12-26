const express = require('express');
const bookController = require('../controllers/bookController');
const { authenticate, requireAdmin } = require('../middleware/authMiddleware');
const { uploadCover } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.get('/', authenticate, bookController.getBooks);
router.get('/:id', authenticate, bookController.getBookById);
router.post('/', authenticate, requireAdmin, uploadCover.single('cover'), bookController.createBook);
router.put('/:id', authenticate, requireAdmin, uploadCover.single('cover'), bookController.updateBook);
router.delete('/:id', authenticate, requireAdmin, bookController.deleteBook);

module.exports = router;
