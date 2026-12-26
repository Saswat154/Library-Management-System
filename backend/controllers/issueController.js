const pool = require('../config/db');
const { logActivity, createNotification } = require('../utils/logger');

async function issueBook(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { student_id, book_id, request_id, issue_date, due_date } = req.body;
    if (!student_id || !book_id) {
      conn.release();
      return res.status(400).json({ message: 'Student and Book are required.' });
    }

    await conn.beginTransaction();

    const [students] = await conn.query(
      'SELECT s.id, s.user_id, u.name, u.status FROM students s JOIN users u ON s.user_id = u.id WHERE s.id = ?',
      [student_id]
    );
    if (students.length === 0) {
      await conn.rollback();
      conn.release();
      return res.status(404).json({ message: 'Student not found.' });
    }
    if (students[0].status !== 'active') {
      await conn.rollback();
      conn.release();
      return res.status(400).json({ message: 'Cannot issue book to a blocked student.' });
    }

    const [books] = await conn.query(
      'SELECT id, title, available_copies FROM books WHERE id = ? FOR UPDATE',
      [book_id]
    );
    if (books.length === 0) {
      await conn.rollback();
      conn.release();
      return res.status(404).json({ message: 'Book not found.' });
    }
    if (books[0].available_copies <= 0) {
      await conn.rollback();
      conn.release();
      return res.status(400).json({ message: 'No available copies of this book.' });
    }

    const [dupIssue] = await conn.query(
      "SELECT id FROM book_issues WHERE student_id = ? AND book_id = ? AND status IN ('Issued', 'Overdue')",
      [student_id, book_id]
    );
    if (dupIssue.length > 0) {
      await conn.rollback();
      conn.release();
      return res.status(400).json({ message: 'Student already has an active issue for this book.' });
    }

    const [settingsRows] = await conn.query(
      "SELECT setting_key, setting_value FROM settings WHERE setting_key IN ('borrowing_duration_days', 'max_books_per_student')"
    );
    const settingsMap = Object.fromEntries(settingsRows.map((r) => [r.setting_key, parseInt(r.setting_value, 10)]));
    const durationDays = settingsMap.borrowing_duration_days || 14;
    const maxBooks = settingsMap.max_books_per_student || 5;

    const [activeCount] = await conn.query(
      "SELECT COUNT(*) AS count FROM book_issues WHERE student_id = ? AND status IN ('Issued', 'Overdue')",
      [student_id]
    );
    if (activeCount[0].count >= maxBooks) {
      await conn.rollback();
      conn.release();
      return res.status(400).json({ message: `Student has reached maximum borrowing limit (${maxBooks}).` });
    }

    const issueDateVal = issue_date || new Date().toISOString().split('T')[0];
    let dueDateVal = due_date;
    if (!dueDateVal) {
      const d = new Date(issueDateVal);
      d.setDate(d.getDate() + durationDays);
      dueDateVal = d.toISOString().split('T')[0];
    }

    const [issueRes] = await conn.query(
      'INSERT INTO book_issues (request_id, student_id, book_id, issued_by, issue_date, due_date, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [request_id || null, student_id, book_id, req.user.id, issueDateVal, dueDateVal, 'Issued']
    );

    await conn.query('UPDATE books SET available_copies = available_copies - 1 WHERE id = ?', [book_id]);

    if (request_id) {
      await conn.query(
        "UPDATE book_requests SET status = 'Issued', processed_by = ?, processed_at = NOW() WHERE id = ?",
        [req.user.id, request_id]
      );
    }

    await conn.commit();

    await createNotification(
      students[0].user_id,
      'Book Issued',
      `"${books[0].title}" has been issued to you. Due date: ${dueDateVal}.`,
      'info'
    );
    await logActivity(req.user.id, 'ISSUE_BOOK', `Issued "${books[0].title}" to ${students[0].name} (Issue #${issueRes.insertId})`);

    res.status(201).json({ id: issueRes.insertId, message: 'Book issued successfully.' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

async function getIssues(req, res, next) {
  try {
    const { status = '', search = '' } = req.query;
    const conditions = [];
    const params = [];

    if (status) {
      conditions.push('bi.status = ?');
      params.push(status);
    }
    if (search) {
      conditions.push('(b.title LIKE ? OR u.name LIKE ? OR s.student_code LIKE ? OR CAST(bi.id AS CHAR) = ?)');
      const s = `%${search}%`;
      params.push(s, s, s, search);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT bi.*, b.title AS book_title, b.isbn, s.student_code, u.name AS student_name,
              GREATEST(0, DATEDIFF(CURDATE(), bi.due_date)) AS overdue_days
       FROM book_issues bi
       JOIN books b ON bi.book_id = b.id
       JOIN students s ON bi.student_id = s.id
       JOIN users u ON s.user_id = u.id
       ${whereClause}
       ORDER BY bi.created_at DESC`,
      params
    );

    res.json({ issues: rows });
  } catch (err) {
    next(err);
  }
}

async function getMyIssues(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT bi.*, b.title AS book_title, b.isbn, b.cover_image, a.author_name,
              br.return_date, br.condition AS return_condition,
              f.fine_amount, f.payment_status,
              GREATEST(0, DATEDIFF(CURDATE(), bi.due_date)) AS overdue_days,
              DATEDIFF(bi.due_date, CURDATE()) AS remaining_days
       FROM book_issues bi
       JOIN books b ON bi.book_id = b.id
       JOIN authors a ON b.author_id = a.id
       LEFT JOIN book_returns br ON br.issue_id = bi.id
       LEFT JOIN fines f ON f.issue_id = bi.id
       WHERE bi.student_id = ?
       ORDER BY bi.created_at DESC`,
      [req.user.student_id]
    );
    res.json({ issues: rows });
  } catch (err) {
    next(err);
  }
}

async function getIssueById(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT bi.*, b.title AS book_title, b.isbn, s.student_code, u.name AS student_name, u.email AS student_email
       FROM book_issues bi
       JOIN books b ON bi.book_id = b.id
       JOIN students s ON bi.student_id = s.id
       JOIN users u ON s.user_id = u.id
       WHERE bi.id = ?`,
      [req.params.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Issue record not found.' });
    }
    if (req.user.role === 'student' && rows[0].student_id !== req.user.student_id) {
      return res.status(403).json({ message: 'Access denied.' });
    }
    res.json({ issue: rows[0] });
  } catch (err) {
    next(err);
  }
}

module.exports = { issueBook, getIssues, getMyIssues, getIssueById };
