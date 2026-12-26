const pool = require('../config/db');
const { logActivity } = require('../utils/logger');

async function getNotifications(req, res, next) {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50',
      [req.user.id]
    );
    res.json({ notifications: rows });
  } catch (err) {
    next(err);
  }
}

async function markAsRead(req, res, next) {
  try {
    await pool.query(
      'UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    res.json({ message: 'Notification marked as read.' });
  } catch (err) {
    next(err);
  }
}

async function getActivityLogs(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT al.*, u.name AS user_name, u.role AS user_role
       FROM activity_logs al
       LEFT JOIN users u ON al.user_id = u.id
       ORDER BY al.created_at DESC
       LIMIT 100`
    );
    res.json({ logs: rows });
  } catch (err) {
    next(err);
  }
}

async function getSettings(req, res, next) {
  try {
    const [rows] = await pool.query('SELECT * FROM settings ORDER BY id ASC');
    res.json({ settings: rows });
  } catch (err) {
    next(err);
  }
}

async function updateSettings(req, res, next) {
  try {
    const { settings } = req.body;
    if (!Array.isArray(settings)) {
      return res.status(400).json({ message: 'Settings array is required.' });
    }
    for (const item of settings) {
      await pool.query(
        'UPDATE settings SET setting_value = ? WHERE setting_key = ?',
        [String(item.setting_value), item.setting_key]
      );
    }
    await logActivity(req.user.id, 'UPDATE_SETTINGS', 'Updated library policy settings');
    res.json({ message: 'Settings updated successfully.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getNotifications, markAsRead, getActivityLogs, getSettings, updateSettings };
