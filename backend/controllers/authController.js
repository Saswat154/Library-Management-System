const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const pool = require('../config/db');
const { logActivity } = require('../utils/logger');

function generateToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET || 'dev_fallback_secret',
    { expiresIn: '24h' }
  );
}

async function login(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    }

    const { email, password } = req.body;
    const [rows] = await pool.query(
      'SELECT id, name, email, password, role, status FROM users WHERE email = ?',
      [email]
    );

    if (rows.length === 0) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const user = rows[0];
    if (user.status !== 'active') {
      return res.status(403).json({ message: 'Your account is blocked. Please contact the administrator.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    let studentInfo = null;
    if (user.role === 'student') {
      const [students] = await pool.query(
        'SELECT id, student_code, phone, department, course, academic_year, address FROM students WHERE user_id = ?',
        [user.id]
      );
      studentInfo = students[0] || null;
    }

    const token = generateToken(user);
    await logActivity(user.id, 'LOGIN', `${user.role} logged in (${user.email})`);

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        student: studentInfo
      }
    });
  } catch (err) {
    next(err);
  }
}

async function register(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      conn.release();
      return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    }

    const { name, email, password, phone, department, course, academic_year, address } = req.body;
    const [existing] = await conn.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      conn.release();
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    await conn.beginTransaction();
    const hashedPassword = await bcrypt.hash(password, 12);
    const [userRes] = await conn.query(
      'INSERT INTO users (name, email, password, role, status) VALUES (?, ?, ?, ?, ?)',
      [name, email, hashedPassword, 'student', 'active']
    );

    const userId = userRes.insertId;
    const studentCode = `STU${new Date().getFullYear()}${String(userId).padStart(4, '0')}`;

    await conn.query(
      'INSERT INTO students (user_id, student_code, phone, department, course, academic_year, address) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [userId, studentCode, phone || null, department || null, course || null, academic_year || null, address || null]
    );

    await conn.commit();
    await logActivity(userId, 'REGISTER', `New student registered: ${name} (${studentCode})`);

    const token = generateToken({ id: userId, role: 'student' });
    res.status(201).json({
      message: 'Registration successful.',
      token,
      user: {
        id: userId,
        name,
        email,
        role: 'student',
        status: 'active',
        student: { student_code: studentCode, phone, department, course, academic_year, address }
      }
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

async function getMe(req, res, next) {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, email, role, status, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }
    const user = rows[0];
    if (user.role === 'student') {
      const [students] = await pool.query(
        'SELECT id, student_code, phone, department, course, academic_year, address, created_at FROM students WHERE user_id = ?',
        [user.id]
      );
      user.student = students[0] || null;
    }
    res.json({ user });
  } catch (err) {
    next(err);
  }
}

async function logout(req, res, next) {
  try {
    await logActivity(req.user.id, 'LOGOUT', `${req.user.role} logged out (${req.user.email})`);
    res.json({ message: 'Logged out successfully.' });
  } catch (err) {
    next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const { currentPassword, newPassword } = req.body;
    const [rows] = await pool.query('SELECT password FROM users WHERE id = ?', [req.user.id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const isMatch = await bcrypt.compare(currentPassword, rows[0].password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }

    const hashed = await bcrypt.hash(newPassword, 12);
    await pool.query('UPDATE users SET password = ? WHERE id = ?', [hashed, req.user.id]);
    await logActivity(req.user.id, 'CHANGE_PASSWORD', 'User changed their password');

    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
}

async function updateProfile(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { name, phone, department, course, academic_year, address } = req.body;
    await conn.beginTransaction();
    if (name) {
      await conn.query('UPDATE users SET name = ? WHERE id = ?', [name, req.user.id]);
    }
    if (req.user.role === 'student') {
      await conn.query(
        'UPDATE students SET phone = ?, department = ?, course = ?, academic_year = ?, address = ? WHERE user_id = ?',
        [phone || null, department || null, course || null, academic_year || null, address || null, req.user.id]
      );
    }
    await conn.commit();
    res.json({ message: 'Profile updated successfully.' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

module.exports = { login, register, getMe, logout, changePassword, updateProfile };
