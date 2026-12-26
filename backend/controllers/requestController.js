const pool = require('../config/db');
const { logActivity, createNotification, notifyAdmins } = require('../utils/logger');

async function createRequest(req, res, next) {
  try {
    const studentId = req.user.student_id;
    const { book_id } = req.body;

    if (!studentId) {
      return res.status(400).json({ message: 'Student profile not found.' });
    }
    if (!book_id) {
      return res.status(400).json({ message: 'Book ID is required.' });
    }

    const [books] = await pool.query('SELECT id, title, available_copies FROM books WHERE id = ?', [book_id]);
    if (books.length === 0) {
      return res.status(404).json({ message: 'Book not found.' });
    }
    if (books[0].available_copies <= 0) {
      return res.status(400).json({ message: 'This book is currently unavailable.' });
    }

    const [dupReq] = await pool.query(
      "SELECT id FROM book_requests WHERE student_id = ? AND book_id = ? AND status IN ('Pending', 'Approved')",
      [studentId, book_id]
    );
    if (dupReq.length > 0) {
      return res.status(400).json({ message: 'You already have a pending or approved request for this book.' });
    }

    const [dupIssue] = await pool.query(
      "SELECT id FROM book_issues WHERE student_id = ? AND book_id = ? AND status IN ('Issued', 'Overdue')",
      [studentId, book_id]
    );
    if (dupIssue.length > 0) {
      return res.status(400).json({ message: 'You currently have this book issued.' });
    }

    const [limitRows] = await pool.query("SELECT setting_value FROM settings WHERE setting_key = 'max_books_per_student'");
    const maxBooks = parseInt(limitRows[0]?.setting_value || '5', 10);

    const [activeCount] = await pool.query(
      "SELECT COUNT(*) AS count FROM book_issues WHERE student_id = ? AND status IN ('Issued', 'Overdue')",
      [studentId]
    );
    if (activeCount[0].count >= maxBooks) {
      return res.status(400).json({ message: `Borrowing limit reached (max ${maxBooks} books).` });
    }

    const [result] = await pool.query(
      'INSERT INTO book_requests (student_id, book_id) VALUES (?, ?)',
      [studentId, book_id]
    );

    await logActivity(req.user.id, 'REQUEST_BOOK', `Requested book: ${books[0].title}`);
    await notifyAdmins('New Book Request', `${req.user.name} requested "${books[0].title}".`, 'info');

    res.status(201).json({ id: result.insertId, message: 'Book request submitted successfully.' });
  } catch (err) {
    next(err);
  }
}

async function getAllRequests(req, res, next) {
  try {
    const { status = '' } = req.query;
    const conditions = [];
    const params = [];
    if (status) {
      conditions.push('br.status = ?');
      params.push(status);
    }
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [rows] = await pool.query(
      `SELECT br.*, b.title AS book_title, b.isbn, b.available_copies,
              s.student_code, u.name AS student_name, u.email AS student_email
       FROM book_requests br
       JOIN books b ON br.book_id = b.id
       JOIN students s ON br.student_id = s.id
       JOIN users u ON s.user_id = u.id
       ${whereClause}
       ORDER BY br.created_at DESC`,
      params
    );
    res.json({ requests: rows });
  } catch (err) {
    next(err);
  }
}

async function getMyRequests(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT br.*, b.title AS book_title, b.isbn, b.cover_image, a.author_name
       FROM book_requests br
       JOIN books b ON br.book_id = b.id
       JOIN authors a ON b.author_id = a.id
       WHERE br.student_id = ?
       ORDER BY br.created_at DESC`,
      [req.user.student_id]
    );
    res.json({ requests: rows });
  } catch (err) {
    next(err);
  }
}

async function approveRequest(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT br.*, b.title, s.user_id AS student_user_id
       FROM book_requests br
       JOIN books b ON br.book_id = b.id
       JOIN students s ON br.student_id = s.id
       WHERE br.id = ?`,
      [req.params.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Request not found.' });
    }
    if (rows[0].status !== 'Pending') {
      return res.status(400).json({ message: 'Only pending requests can be approved.' });
    }

    await pool.query(
      "UPDATE book_requests SET status = 'Approved', processed_by = ?, processed_at = NOW(), admin_remarks = ? WHERE id = ?",
      [req.user.id, req.body.admin_remarks || null, req.params.id]
    );

    await createNotification(
      rows[0].student_user_id,
      'Book Request Approved',
      `Your request for "${rows[0].title}" has been approved. Please collect it from the library.`,
      'success'
    );
    await logActivity(req.user.id, 'APPROVE_REQUEST', `Approved request ID ${req.params.id}`);

    res.json({ message: 'Request approved successfully.' });
  } catch (err) {
    next(err);
  }
}

async function rejectRequest(req, res, next) {
  try {
    const { admin_remarks } = req.body;
    const [rows] = await pool.query(
      `SELECT br.*, b.title, s.user_id AS student_user_id
       FROM book_requests br
       JOIN books b ON br.book_id = b.id
       JOIN students s ON br.student_id = s.id
       WHERE br.id = ?`,
      [req.params.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Request not found.' });
    }
    if (rows[0].status !== 'Pending') {
      return res.status(400).json({ message: 'Only pending requests can be rejected.' });
    }

    await pool.query(
      "UPDATE book_requests SET status = 'Rejected', processed_by = ?, processed_at = NOW(), admin_remarks = ? WHERE id = ?",
      [req.user.id, admin_remarks || 'Rejected by administrator', req.params.id]
    );

    await createNotification(
      rows[0].student_user_id,
      'Book Request Rejected',
      `Your request for "${rows[0].title}" was rejected. Reason: ${admin_remarks || 'Not specified'}`,
      'warning'
    );
    await logActivity(req.user.id, 'REJECT_REQUEST', `Rejected request ID ${req.params.id}`);

    res.json({ message: 'Request rejected successfully.' });
  } catch (err) {
    next(err);
  }
}

async function cancelRequest(req, res, next) {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM book_requests WHERE id = ? AND student_id = ?',
      [req.params.id, req.user.student_id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Request not found.' });
    }
    if (rows[0].status !== 'Pending') {
      return res.status(400).json({ message: 'Only pending requests can be cancelled.' });
    }

    await pool.query("UPDATE book_requests SET status = 'Cancelled' WHERE id = ?", [req.params.id]);
    await logActivity(req.user.id, 'CANCEL_REQUEST', `Cancelled request ID ${req.params.id}`);
    res.json({ message: 'Request cancelled successfully.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { createRequest, getAllRequests, getMyRequests, approveRequest, rejectRequest, cancelRequest };
