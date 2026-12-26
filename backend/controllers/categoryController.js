const pool = require('../config/db');
const { logActivity } = require('../utils/logger');

async function getCategories(req, res, next) {
  try {
    const search = req.query.search ? `%${req.query.search}%` : '%';
    const [rows] = await pool.query(
      `SELECT c.*, COUNT(b.id) AS book_count
       FROM categories c
       LEFT JOIN books b ON b.category_id = c.id
       WHERE c.category_name LIKE ?
       GROUP BY c.id
       ORDER BY c.category_name ASC`,
      [search]
    );
    res.json({ categories: rows });
  } catch (err) {
    next(err);
  }
}

async function createCategory(req, res, next) {
  try {
    const { category_name, description } = req.body;
    if (!category_name || !category_name.trim()) {
      return res.status(400).json({ message: 'Category name is required.' });
    }
    const [result] = await pool.query(
      'INSERT INTO categories (category_name, description) VALUES (?, ?)',
      [category_name.trim(), description || null]
    );
    await logActivity(req.user.id, 'CREATE_CATEGORY', `Created category: ${category_name.trim()}`);
    res.status(201).json({ id: result.insertId, message: 'Category created successfully.' });
  } catch (err) {
    next(err);
  }
}

async function updateCategory(req, res, next) {
  try {
    const { category_name, description } = req.body;
    if (!category_name || !category_name.trim()) {
      return res.status(400).json({ message: 'Category name is required.' });
    }
    const [result] = await pool.query(
      'UPDATE categories SET category_name = ?, description = ? WHERE id = ?',
      [category_name.trim(), description || null, req.params.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Category not found.' });
    }
    await logActivity(req.user.id, 'UPDATE_CATEGORY', `Updated category ID ${req.params.id}`);
    res.json({ message: 'Category updated successfully.' });
  } catch (err) {
    next(err);
  }
}

async function deleteCategory(req, res, next) {
  try {
    const [books] = await pool.query('SELECT COUNT(*) AS count FROM books WHERE category_id = ?', [req.params.id]);
    if (books[0].count > 0) {
      return res.status(400).json({ message: 'Cannot delete category that has books assigned.' });
    }
    const [result] = await pool.query('DELETE FROM categories WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Category not found.' });
    }
    await logActivity(req.user.id, 'DELETE_CATEGORY', `Deleted category ID ${req.params.id}`);
    res.json({ message: 'Category deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getCategories, createCategory, updateCategory, deleteCategory };
