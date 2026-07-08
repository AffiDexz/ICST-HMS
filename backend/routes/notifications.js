const express = require('express');
const pool = require('../config/db');
const { authRequired } = require('../middleware/auth');

const router = express.Router();
router.use(authRequired);

// GET /api/notifications/me — current user's notifications
router.get('/me', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM notifications WHERE user_email = :email ORDER BY created_at DESC LIMIT 50',
      { email: req.user.email }
    );
    const unread = rows.filter((n) => !n.is_read).length;
    res.json({ notifications: rows, unread });
  } catch (err) { next(err); }
});

// PATCH /api/notifications/:id/read
router.patch('/:id/read', async (req, res, next) => {
  try {
    await pool.query('UPDATE notifications SET is_read = 1 WHERE id = :id AND user_email = :email',
      { id: req.params.id, email: req.user.email });
    res.json({ message: 'Marked as read.' });
  } catch (err) { next(err); }
});

// PATCH /api/notifications/read-all
router.patch('/read-all', async (req, res, next) => {
  try {
    await pool.query('UPDATE notifications SET is_read = 1 WHERE user_email = :email', { email: req.user.email });
    res.json({ message: 'All marked as read.' });
  } catch (err) { next(err); }
});

module.exports = router;
