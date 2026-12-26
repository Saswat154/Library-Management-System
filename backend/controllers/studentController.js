const bcrypt = require('bcrypt');
const pool = require('../config/db');
const { logActivity } = require('../utils/logger');

async function getStudents(req, res, next) {
  try {
    const { search = '', status = '', department = '' } = req.query;
    const conditions = ["u.role = 'student'"];
    const params = [];

    if (search) {
      conditions.push('(u.name LIKE ? OR u.email LIKE ? OR s.student_code LIKE ?)');
      const s = `%${search}%`;
      params.push(s, s, s);
    }
    if (status) {
      conditions.push('u.status = ?');
      params.push(status);
    }
    if (department) {
      conditions.push('s.department = ?');
      params.push(department);
    }

    const [rows] = await pool.query(
      `SELECT s.*, u.name, u.email, u.status, u.created_at AS registration_date,
        (SELECT COUNT(*) FROM book_issues bi WHERE bi.student_id = s.id AND bi.status IN ('Issued', 'Overdue')) AS active_issues,
        (SELECT COALESCE(SUM(f.fine_amount), 0) FROM fines f WHERE f.student_id = s.id AND f.payment_status = 'Unpaid') AS outstanding_fines
       FROM students s
       JOIN users u ON s.user_id = u.id
       WHERE ${conditions.join(' AND ')}
       ORDER BY u.created_at DESC`,
      params
    );

    res.json({ students: rows });
  } catch (err) {
    next(err);
  }
}

async function getStudentById(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT s.*, u.name, u.email, u.status, u.created_at AS registration_date
       FROM students s
       JOIN users u ON s.user_id = u.id
       WHERE s.id = ?`,
      [req.params.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Student not found.' });
    }

    const [issues] = await pool.query(
      `SELECT bi.*, b.title, b.isbn
       FROM book_issues bi
       JOIN books b ON bi.book_id = b.id
       WHERE bi.student_id = ?
       ORDER BY bi.created_at DESC`,
      [req.params.id]
    );

    const [fines] = await pool.query(
      `SELECT f.*, b.title
       FROM fines f
       JOIN book_issues bi ON f.issue_id = bi.id
       JOIN books b ON bi.book_id = b.id
       WHERE f.student_id = ?
       ORDER BY f.created_at DESC`,
      [req.params.id]
    );

    res.json({ student: rows[0], issues, fines });
  } catch (err) {
    next(err);
  }
}

async function createStudent(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { name, email, password, phone, department, course, academic_year, address } = req.body;
    if (!name || !email || !password) {
      conn.release();
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }

    await conn.beginTransaction();
    const hashed = await bcrypt.hash(password, 12);
    const [userRes] = await conn.query(
      'INSERT INTO users (name, email, password, role, status) VALUES (?, ?, ?, ?, ?)',
      [name.trim(), email.trim(), hashed, 'student', 'active']
    );
    const userId = userRes.insertId;
    const studentCode = `STU${new Date().getFullYear()}${String(userId).padStart(4, '0')}`;

    const [studentRes] = await conn.query(
      'INSERT INTO students (user_id, student_code, phone, department, course, academic_year, address) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [userId, studentCode, phone || null, department || null, course || null, academic_year || null, address || null]
    );

    await conn.commit();
    await logActivity(req.user.id, 'CREATE_STUDENT', `Admin registered student ${name} (${studentCode})`);
    res.status(201).json({ id: studentRes.insertId, student_code: studentCode, message: 'Student registered successfully.' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

async function updateStudent(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { name, email, phone, department, course, academic_year, address } = req.body;
    const [rows] = await conn.query('SELECT user_id FROM students WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      conn.release();
      return res.status(404).json({ message: 'Student not found.' });
    }

    await conn.beginTransaction();
    if (name || email) {
      await conn.query(
        'UPDATE users SET name = COALESCE(?, name), email = COALESCE(?, email) WHERE id = ?',
        [name || null, email || null, rows[0].user_id]
      );
    }
    await conn.query(
      'UPDATE students SET phone = ?, department = ?, course = ?, academic_year = ?, address = ? WHERE id = ?',
      [phone || null, department || null, course || null, academic_year || null, address || null, req.params.id]
    );
    await conn.commit();
    await logActivity(req.user.id, 'UPDATE_STUDENT', `Updated student ID ${req.params.id}`);
    res.json({ message: 'Student updated successfully.' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

async function updateStudentStatus(req, res, next) {
  try {
    const { status } = req.body;
    if (!['active', 'blocked'].includes(status)) {
      return res.status(400).json({ message: 'Status must be active or blocked.' });
    }
    const [rows] = await pool.query('SELECT user_id FROM students WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Student not found.' });
    }
    await pool.query('UPDATE users SET status = ? WHERE id = ?', [status, rows[0].user_id]);
    await logActivity(req.user.id, 'UPDATE_STUDENT_STATUS', `Set student ID ${req.params.id} status to ${status}`);
    res.json({ message: `Student account ${status === 'active' ? 'activated' : 'blocked'} successfully.` });
  } catch (err) {
    next(err);
  }
}

module.exports = { getStudents, getStudentById, createStudent, updateStudent, updateStudentStatus };
