const pool = require('../config/db');
const { logActivity } = require('../utils/logger');

async function getAuthors(req, res, next) {
  try {
    const search = req.query.search ? `%${req.query.search}%` : '%';
    const [rows] = await pool.query(
      `SELECT a.*, COUNT(b.id) AS book_count
       FROM authors a
       LEFT JOIN books b ON b.author_id = a.id
       WHERE a.author_name LIKE ?
       GROUP BY a.id
       ORDER BY a.author_name ASC`,
      [search]
    );
    res.json({ authors: rows });
  } catch (err) {
    next(err);
  }
}

async function createAuthor(req, res, next) {
  try {
    const { author_name, biography } = req.body;
    if (!author_name || !author_name.trim()) {
      return res.status(400).json({ message: 'Author name is required.' });
    }
    const [result] = await pool.query(
      'INSERT INTO authors (author_name, biography) VALUES (?, ?)',
      [author_name.trim(), biography || null]
    );
    await logActivity(req.user.id, 'CREATE_AUTHOR', `Created author: ${author_name.trim()}`);
    res.status(201).json({ id: result.insertId, message: 'Author created successfully.' });
  } catch (err) {
    next(err);
  }
}

async function updateAuthor(req, res, next) {
  try {
    const { author_name, biography } = req.body;
    if (!author_name || !author_name.trim()) {
      return res.status(400).json({ message: 'Author name is required.' });
    }
    const [result] = await pool.query(
      'UPDATE authors SET author_name = ?, biography = ? WHERE id = ?',
      [author_name.trim(), biography || null, req.params.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Author not found.' });
    }
    await logActivity(req.user.id, 'UPDATE_AUTHOR', `Updated author ID ${req.params.id}`);
    res.json({ message: 'Author updated successfully.' });
  } catch (err) {
    next(err);
  }
}

async function deleteAuthor(req, res, next) {
  try {
    const [books] = await pool.query('SELECT COUNT(*) AS count FROM books WHERE author_id = ?', [req.params.id]);
    if (books[0].count > 0) {
      return res.status(400).json({ message: 'Cannot delete author that has books assigned.' });
    }
    const [result] = await pool.query('DELETE FROM authors WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Author not found.' });
    }
    await logActivity(req.user.id, 'DELETE_AUTHOR', `Deleted author ID ${req.params.id}`);
    res.json({ message: 'Author deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getAuthors, createAuthor, updateAuthor, deleteAuthor };
