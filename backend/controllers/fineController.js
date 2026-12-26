const pool = require('../config/db');

async function getFines(req, res, next) {
  try {
    const { status = '' } = req.query;
    const conditions = [];
    const params = [];
    if (status) {
      conditions.push('f.payment_status = ?');
      params.push(status);
    }
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [rows] = await pool.query(
      `SELECT f.*, bi.issue_date, bi.due_date, br.return_date,
              b.title AS book_title, s.student_code, u.name AS student_name
       FROM fines f
       JOIN book_issues bi ON f.issue_id = bi.id
       JOIN books b ON bi.book_id = b.id
       JOIN students s ON f.student_id = s.id
       JOIN users u ON s.user_id = u.id
       LEFT JOIN book_returns br ON br.issue_id = bi.id
       ${whereClause}
       ORDER BY f.created_at DESC`,
      params
    );
    res.json({ fines: rows });
  } catch (err) {
    next(err);
  }
}

async function getMyFines(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT f.*, bi.issue_date, bi.due_date, br.return_date, b.title AS book_title
       FROM fines f
       JOIN book_issues bi ON f.issue_id = bi.id
       JOIN books b ON bi.book_id = b.id
       LEFT JOIN book_returns br ON br.issue_id = bi.id
       WHERE f.student_id = ?
       ORDER BY f.created_at DESC`,
      [req.user.student_id]
    );
    res.json({ fines: rows });
  } catch (err) {
    next(err);
  }
}

async function getFineById(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT f.*, bi.issue_date, bi.due_date, b.title AS book_title, s.student_code, u.name AS student_name
       FROM fines f
       JOIN book_issues bi ON f.issue_id = bi.id
       JOIN books b ON bi.book_id = b.id
       JOIN students s ON f.student_id = s.id
       JOIN users u ON s.user_id = u.id
       WHERE f.id = ?`,
      [req.params.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Fine record not found.' });
    }
    if (req.user.role === 'student' && rows[0].student_id !== req.user.student_id) {
      return res.status(403).json({ message: 'Access denied.' });
    }
    res.json({ fine: rows[0] });
  } catch (err) {
    next(err);
  }
}

module.exports = { getFines, getMyFines, getFineById };
