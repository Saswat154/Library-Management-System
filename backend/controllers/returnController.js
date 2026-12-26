const pool = require('../config/db');
const { logActivity, createNotification } = require('../utils/logger');

async function returnBook(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { issue_id, return_date, condition = 'Good', remarks } = req.body;
    if (!issue_id) {
      conn.release();
      return res.status(400).json({ message: 'Issue ID is required.' });
    }

    await conn.beginTransaction();

    const [issues] = await conn.query(
      `SELECT bi.*, b.title, s.user_id AS student_user_id, u.name AS student_name
       FROM book_issues bi
       JOIN books b ON bi.book_id = b.id
       JOIN students s ON bi.student_id = s.id
       JOIN users u ON s.user_id = u.id
       WHERE bi.id = ? FOR UPDATE`,
      [issue_id]
    );

    if (issues.length === 0) {
      await conn.rollback();
      conn.release();
      return res.status(404).json({ message: 'Issue record not found.' });
    }
    if (issues[0].status === 'Returned') {
      await conn.rollback();
      conn.release();
      return res.status(400).json({ message: 'This book has already been returned.' });
    }

    const issue = issues[0];
    const returnDateVal = return_date || new Date().toISOString().split('T')[0];

    const due = new Date(issue.due_date);
    const ret = new Date(returnDateVal);
    const diffMs = ret.getTime() - due.getTime();
    const overdueDays = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));

    await conn.query(
      'INSERT INTO book_returns (issue_id, returned_by, return_date, `condition`, remarks) VALUES (?, ?, ?, ?, ?)',
      [issue_id, req.user.id, returnDateVal, condition, remarks || null]
    );

    await conn.query("UPDATE book_issues SET status = 'Returned' WHERE id = ?", [issue_id]);
    await conn.query(
      'UPDATE books SET available_copies = LEAST(total_copies, available_copies + 1) WHERE id = ?',
      [issue.book_id]
    );

    let fineAmount = 0;
    if (overdueDays > 0) {
      const [fineSetting] = await conn.query("SELECT setting_value FROM settings WHERE setting_key = 'fine_per_day'");
      const finePerDay = parseFloat(fineSetting[0]?.setting_value || '5');
      fineAmount = overdueDays * finePerDay;

      await conn.query(
        "INSERT INTO fines (issue_id, student_id, overdue_days, fine_per_day, fine_amount, payment_status) VALUES (?, ?, ?, ?, ?, 'Unpaid')",
        [issue_id, issue.student_id, overdueDays, finePerDay, fineAmount]
      );

      await createNotification(
        issue.student_user_id,
        'Overdue Fine Recorded',
        `A fine of Rs. ${fineAmount.toFixed(2)} (${overdueDays} overdue days) has been recorded for "${issue.title}".`,
        'warning'
      );
    }

    await conn.commit();

    await createNotification(
      issue.student_user_id,
      'Book Returned',
      `"${issue.title}" has been marked as returned on ${returnDateVal}.`,
      'success'
    );
    await logActivity(req.user.id, 'RETURN_BOOK', `Returned "${issue.title}" (Issue #${issue_id}), overdue: ${overdueDays} days, fine: Rs. ${fineAmount}`);

    res.status(201).json({
      message: 'Book returned successfully.',
      overdue_days: overdueDays,
      fine_amount: fineAmount
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

async function getReturns(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT br.*, bi.issue_date, bi.due_date, b.title AS book_title, b.isbn,
              s.student_code, u.name AS student_name,
              f.overdue_days, f.fine_amount, f.payment_status
       FROM book_returns br
       JOIN book_issues bi ON br.issue_id = bi.id
       JOIN books b ON bi.book_id = b.id
       JOIN students s ON bi.student_id = s.id
       JOIN users u ON s.user_id = u.id
       LEFT JOIN fines f ON f.issue_id = bi.id
       ORDER BY br.created_at DESC`
    );
    res.json({ returns: rows });
  } catch (err) {
    next(err);
  }
}

async function getMyReturns(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT br.*, bi.issue_date, bi.due_date, b.title AS book_title, b.isbn,
              f.overdue_days, f.fine_amount, f.payment_status
       FROM book_returns br
       JOIN book_issues bi ON br.issue_id = bi.id
       JOIN books b ON bi.book_id = b.id
       LEFT JOIN fines f ON f.issue_id = bi.id
       WHERE bi.student_id = ?
       ORDER BY br.created_at DESC`,
      [req.user.student_id]
    );
    res.json({ returns: rows });
  } catch (err) {
    next(err);
  }
}

module.exports = { returnBook, getReturns, getMyReturns };
