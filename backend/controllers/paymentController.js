const pool = require('../config/db');
const { logActivity, createNotification } = require('../utils/logger');

async function recordPayment(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { fine_id, payment_method = 'Cash', payment_reference } = req.body;
    if (!fine_id) {
      conn.release();
      return res.status(400).json({ message: 'Fine ID is required.' });
    }

    await conn.beginTransaction();

    const [fines] = await conn.query(
      `SELECT f.*, s.user_id AS student_user_id, u.name AS student_name
       FROM fines f
       JOIN students s ON f.student_id = s.id
       JOIN users u ON s.user_id = u.id
       WHERE f.id = ? FOR UPDATE`,
      [fine_id]
    );

    if (fines.length === 0) {
      await conn.rollback();
      conn.release();
      return res.status(404).json({ message: 'Fine record not found.' });
    }
    if (fines[0].payment_status === 'Paid') {
      await conn.rollback();
      conn.release();
      return res.status(400).json({ message: 'This fine has already been paid.' });
    }

    const fine = fines[0];
    const [payRes] = await conn.query(
      'INSERT INTO payments (fine_id, student_id, amount, payment_method, payment_reference, recorded_by) VALUES (?, ?, ?, ?, ?, ?)',
      [fine_id, fine.student_id, fine.fine_amount, payment_method, payment_reference || null, req.user.id]
    );

    await conn.query("UPDATE fines SET payment_status = 'Paid' WHERE id = ?", [fine_id]);
    await conn.commit();

    await createNotification(
      fine.student_user_id,
      'Fine Payment Recorded',
      `Your fine payment of Rs. ${Number(fine.fine_amount).toFixed(2)} via ${payment_method} has been recorded.`,
      'success'
    );
    await logActivity(req.user.id, 'RECORD_PAYMENT', `Recorded payment #${payRes.insertId} of Rs. ${fine.fine_amount} for ${fine.student_name}`);

    res.status(201).json({ id: payRes.insertId, message: 'Payment recorded successfully.' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

async function getPayments(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT p.*, s.student_code, u.name AS student_name, f.overdue_days
       FROM payments p
       JOIN students s ON p.student_id = s.id
       JOIN users u ON s.user_id = u.id
       JOIN fines f ON p.fine_id = f.id
       ORDER BY p.paid_at DESC`
    );
    res.json({ payments: rows });
  } catch (err) {
    next(err);
  }
}

async function getMyPayments(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT p.*, f.overdue_days
       FROM payments p
       JOIN fines f ON p.fine_id = f.id
       WHERE p.student_id = ?
       ORDER BY p.paid_at DESC`,
      [req.user.student_id]
    );
    res.json({ payments: rows });
  } catch (err) {
    next(err);
  }
}

module.exports = { recordPayment, getPayments, getMyPayments };
