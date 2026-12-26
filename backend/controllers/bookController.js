const pool = require('../config/db');
const { logActivity } = require('../utils/logger');

async function getBooks(req, res, next) {
  try {
    const {
      search = '',
      category_id = '',
      author_id = '',
      availability = '',
      sort = 'created_at',
      order = 'DESC',
      page = 1,
      limit = 12
    } = req.query;

    const allowedSort = ['title', 'created_at', 'publication_year', 'available_copies'];
    const sortCol = allowedSort.includes(sort) ? `b.${sort}` : 'b.created_at';
    const sortOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    const conditions = [];
    const params = [];

    if (search) {
      conditions.push('(b.title LIKE ? OR b.isbn LIKE ? OR a.author_name LIKE ?)');
      const s = `%${search}%`;
      params.push(s, s, s);
    }
    if (category_id) {
      conditions.push('b.category_id = ?');
      params.push(category_id);
    }
    if (author_id) {
      conditions.push('b.author_id = ?');
      params.push(author_id);
    }
    if (availability === 'available') {
      conditions.push('b.available_copies > 0');
    } else if (availability === 'unavailable') {
      conditions.push('b.available_copies = 0');
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 12));
    const offset = (pageNum - 1) * limitNum;

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM books b
       JOIN authors a ON b.author_id = a.id
       JOIN categories c ON b.category_id = c.id
       ${whereClause}`,
      params
    );

    const [rows] = await pool.query(
      `SELECT b.*, a.author_name, c.category_name
       FROM books b
       JOIN authors a ON b.author_id = a.id
       JOIN categories c ON b.category_id = c.id
       ${whereClause}
       ORDER BY ${sortCol} ${sortOrder}
       LIMIT ? OFFSET ?`,
      [...params, limitNum, offset]
    );

    res.json({
      books: rows,
      pagination: {
        total: countRows[0].total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(countRows[0].total / limitNum)
      }
    });
  } catch (err) {
    next(err);
  }
}

async function getBookById(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT b.*, a.author_name, c.category_name
       FROM books b
       JOIN authors a ON b.author_id = a.id
       JOIN categories c ON b.category_id = c.id
       WHERE b.id = ?`,
      [req.params.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Book not found.' });
    }
    res.json({ book: rows[0] });
  } catch (err) {
    next(err);
  }
}

async function createBook(req, res, next) {
  try {
    const {
      isbn, title, author_id, category_id, publisher,
      publication_year, description, language, total_copies,
      available_copies, shelf_location
    } = req.body;

    if (!title || !author_id || !category_id) {
      return res.status(400).json({ message: 'Title, author, and category are required.' });
    }

    const total = parseInt(total_copies ?? 1, 10);
    const available = available_copies !== undefined ? parseInt(available_copies, 10) : total;

    if (total < 0 || available < 0 || available > total) {
      return res.status(400).json({ message: 'Invalid copy counts. Available copies must be between 0 and total copies.' });
    }

    const coverImage = req.file ? `/uploads/covers/${req.file.filename}` : null;

    const [result] = await pool.query(
      `INSERT INTO books (isbn, title, author_id, category_id, publisher, publication_year, description, language, total_copies, available_copies, shelf_location, cover_image)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        isbn || null, title.trim(), author_id, category_id,
        publisher || null, publication_year || null, description || null,
        language || 'English', total, available, shelf_location || null, coverImage
      ]
    );

    await logActivity(req.user.id, 'CREATE_BOOK', `Added book: ${title.trim()}`);
    res.status(201).json({ id: result.insertId, message: 'Book added successfully.' });
  } catch (err) {
    next(err);
  }
}

async function updateBook(req, res, next) {
  try {
    const {
      isbn, title, author_id, category_id, publisher,
      publication_year, description, language, total_copies,
      available_copies, shelf_location
    } = req.body;

    const [existing] = await pool.query('SELECT * FROM books WHERE id = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Book not found.' });
    }

    const total = total_copies !== undefined ? parseInt(total_copies, 10) : existing[0].total_copies;
    const available = available_copies !== undefined ? parseInt(available_copies, 10) : existing[0].available_copies;

    if (total < 0 || available < 0 || available > total) {
      return res.status(400).json({ message: 'Invalid copy counts. Available copies must be between 0 and total copies.' });
    }

    const coverImage = req.file ? `/uploads/covers/${req.file.filename}` : existing[0].cover_image;

    await pool.query(
      `UPDATE books SET isbn = ?, title = ?, author_id = ?, category_id = ?, publisher = ?,
       publication_year = ?, description = ?, language = ?, total_copies = ?, available_copies = ?,
       shelf_location = ?, cover_image = ? WHERE id = ?`,
      [
        isbn || null, title || existing[0].title, author_id || existing[0].author_id,
        category_id || existing[0].category_id, publisher || null, publication_year || null,
        description || null, language || 'English', total, available,
        shelf_location || null, coverImage, req.params.id
      ]
    );

    await logActivity(req.user.id, 'UPDATE_BOOK', `Updated book ID ${req.params.id}`);
    res.json({ message: 'Book updated successfully.' });
  } catch (err) {
    next(err);
  }
}

async function deleteBook(req, res, next) {
  try {
    const [activeIssues] = await pool.query(
      "SELECT COUNT(*) AS count FROM book_issues WHERE book_id = ? AND status IN ('Issued', 'Overdue')",
      [req.params.id]
    );
    if (activeIssues[0].count > 0) {
      return res.status(400).json({ message: 'Cannot delete book with active issue records.' });
    }

    const [result] = await pool.query('DELETE FROM books WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Book not found.' });
    }

    await logActivity(req.user.id, 'DELETE_BOOK', `Deleted book ID ${req.params.id}`);
    res.json({ message: 'Book deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getBooks, getBookById, createBook, updateBook, deleteBook };
