const pool = require('../config/db');

async function logActivity(userId, action, description) {
  try {
    await pool.query(
      'INSERT INTO activity_logs (user_id, action, description) VALUES (?, ?, ?)',
      [userId || null, action, description]
    );
  } catch (err) {
    console.error('Activity log error:', err.message);
  }
}

async function createNotification(userId, title, message, type = 'info') {
  try {
    await pool.query(
      'INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)',
      [userId, title, message, type]
    );
  } catch (err) {
    console.error('Notification error:', err.message);
  }
}

async function notifyAdmins(title, message, type = 'info') {
  try {
    const [admins] = await pool.query("SELECT id FROM users WHERE role = 'admin' AND status = 'active'");
    for (const admin of admins) {
      await createNotification(admin.id, title, message, type);
    }
  } catch (err) {
    console.error('Notify admins error:', err.message);
  }
}

module.exports = { logActivity, createNotification, notifyAdmins };
