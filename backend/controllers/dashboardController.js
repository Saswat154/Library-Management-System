const pool = require('../config/db');

async function getAdminDashboard(req, res, next) {
  try {
    const [[bookStats]] = await pool.query(
      'SELECT COUNT(*) AS total_books, COALESCE(SUM(total_copies), 0) AS total_copies, COALESCE(SUM(available_copies), 0) AS available_books FROM books'
    );
    const [[issueStats]] = await pool.query(
      "SELECT COUNT(*) AS issued_books FROM book_issues WHERE status IN ('Issued', 'Overdue')"
    );
    const [[overdueStats]] = await pool.query(
      "SELECT COUNT(*) AS overdue_books FROM book_issues WHERE status IN ('Issued', 'Overdue') AND due_date < CURDATE()"
    );
    const [[studentStats]] = await pool.query(
      "SELECT COUNT(*) AS total_students FROM users WHERE role = 'student'"
    );
    const [[requestStats]] = await pool.query(
      "SELECT COUNT(*) AS pending_requests FROM book_requests WHERE status = 'Pending'"
    );
    const [[fineStats]] = await pool.query(
      "SELECT COALESCE(SUM(CASE WHEN payment_status = 'Unpaid' THEN fine_amount ELSE 0 END), 0) AS outstanding_fines, COALESCE(SUM(CASE WHEN payment_status = 'Paid' THEN fine_amount ELSE 0 END), 0) AS paid_fines FROM fines"
    );

    const [monthlyIssues] = await pool.query(
      `SELECT DATE_FORMAT(issue_date, '%b %Y') AS month, COUNT(*) AS count
       FROM book_issues
       GROUP BY DATE_FORMAT(issue_date, '%Y-%m'), DATE_FORMAT(issue_date, '%b %Y')
       ORDER BY DATE_FORMAT(issue_date, '%Y-%m') ASC
       LIMIT 6`
    );

    const [monthlyReturns] = await pool.query(
      `SELECT DATE_FORMAT(return_date, '%b %Y') AS month, COUNT(*) AS count
       FROM book_returns
       GROUP BY DATE_FORMAT(return_date, '%Y-%m'), DATE_FORMAT(return_date, '%b %Y')
       ORDER BY DATE_FORMAT(return_date, '%Y-%m') ASC
       LIMIT 6`
    );

    const [categoryDistribution] = await pool.query(
      `SELECT c.category_name AS name, COUNT(b.id) AS value
       FROM categories c
       LEFT JOIN books b ON b.category_id = c.id
       GROUP BY c.id, c.category_name
       HAVING value > 0`
    );

    const [popularBooks] = await pool.query(
      `SELECT b.id, b.title, COUNT(bi.id) AS borrow_count
       FROM books b
       LEFT JOIN book_issues bi ON bi.book_id = b.id
       GROUP BY b.id, b.title
       ORDER BY borrow_count DESC
       LIMIT 5`
    );

    const [recentActivities] = await pool.query(
      `SELECT al.*, u.name AS user_name
       FROM activity_logs al
       LEFT JOIN users u ON al.user_id = u.id
       ORDER BY al.created_at DESC
       LIMIT 8`
    );

    const [recentRequests] = await pool.query(
      `SELECT br.id, br.status, br.request_date, b.title AS book_title, u.name AS student_name
       FROM book_requests br
       JOIN books b ON br.book_id = b.id
       JOIN students s ON br.student_id = s.id
       JOIN users u ON s.user_id = u.id
       ORDER BY br.created_at DESC
       LIMIT 5`
    );

    const [overdueList] = await pool.query(
      `SELECT bi.id, bi.due_date, DATEDIFF(CURDATE(), bi.due_date) AS overdue_days,
              b.title AS book_title, u.name AS student_name, s.student_code
       FROM book_issues bi
       JOIN books b ON bi.book_id = b.id
       JOIN students s ON bi.student_id = s.id
       JOIN users u ON s.user_id = u.id
       WHERE bi.status IN ('Issued', 'Overdue') AND bi.due_date < CURDATE()
       ORDER BY bi.due_date ASC
       LIMIT 5`
    );

    const [recentBooks] = await pool.query(
      `SELECT b.id, b.title, b.available_copies, b.total_copies, a.author_name, c.category_name
       FROM books b
       JOIN authors a ON b.author_id = a.id
       JOIN categories c ON b.category_id = c.id
       ORDER BY b.created_at DESC
       LIMIT 5`
    );

    res.json({
      stats: {
        total_books: bookStats.total_books,
        total_copies: Number(bookStats.total_copies),
        available_books: Number(bookStats.available_books),
        issued_books: issueStats.issued_books,
        overdue_books: overdueStats.overdue_books,
        total_students: studentStats.total_students,
        pending_requests: requestStats.pending_requests,
        outstanding_fines: Number(fineStats.outstanding_fines),
        paid_fines: Number(fineStats.paid_fines)
      },
      charts: {
        monthlyIssues,
        monthlyReturns,
        categoryDistribution,
        popularBooks
      },
      recentActivities,
      recentRequests,
      overdueList,
      recentBooks
    });
  } catch (err) {
    next(err);
  }
}

async function getStudentDashboard(req, res, next) {
  try {
    const studentId = req.user.student_id;
    const [[borrowed]] = await pool.query(
      "SELECT COUNT(*) AS count FROM book_issues WHERE student_id = ? AND status IN ('Issued', 'Overdue')",
      [studentId]
    );
    const [[pendingReq]] = await pool.query(
      "SELECT COUNT(*) AS count FROM book_requests WHERE student_id = ? AND status = 'Pending'",
      [studentId]
    );
    const [[approvedReq]] = await pool.query(
      "SELECT COUNT(*) AS count FROM book_requests WHERE student_id = ? AND status = 'Approved'",
      [studentId]
    );
    const [[overdue]] = await pool.query(
      "SELECT COUNT(*) AS count FROM book_issues WHERE student_id = ? AND status IN ('Issued', 'Overdue') AND due_date < CURDATE()",
      [studentId]
    );
    const [[fines]] = await pool.query(
      "SELECT COALESCE(SUM(fine_amount), 0) AS total FROM fines WHERE student_id = ? AND payment_status = 'Unpaid'",
      [studentId]
    );

    const [upcomingDue] = await pool.query(
      `SELECT bi.id, bi.due_date, DATEDIFF(bi.due_date, CURDATE()) AS remaining_days, b.title AS book_title
       FROM book_issues bi
       JOIN books b ON bi.book_id = b.id
       WHERE bi.student_id = ? AND bi.status IN ('Issued', 'Overdue')
       ORDER BY bi.due_date ASC
       LIMIT 5`,
      [studentId]
    );

    const [recentBooks] = await pool.query(
      `SELECT b.id, b.title, b.available_copies, b.cover_image, a.author_name, c.category_name
       FROM books b
       JOIN authors a ON b.author_id = a.id
       JOIN categories c ON b.category_id = c.id
       ORDER BY b.created_at DESC
       LIMIT 4`
    );

    const [notifications] = await pool.query(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 5',
      [req.user.id]
    );

    res.json({
      stats: {
        currently_borrowed: borrowed.count,
        pending_requests: pendingReq.count,
        approved_requests: approvedReq.count,
        overdue_books: overdue.count,
        outstanding_fines: Number(fines.total)
      },
      upcomingDue,
      recentBooks,
      notifications
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getAdminDashboard, getStudentDashboard };
