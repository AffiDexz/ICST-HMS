const express = require('express');
const pool = require('../config/db');
const { authRequired, allowRoles } = require('../middleware/auth');

const router = express.Router();
router.use(authRequired);

const CATEGORIES = ['General', 'Hostel', 'Maintenance', 'Fee Reminder', 'Emergency', 'Events'];

// GET /api/notices — all roles can view (optional ?category=)
router.get('/', async (req, res, next) => {
  try {
    const { category = '' } = req.query;
    let sql = 'SELECT * FROM notices WHERE 1=1';
    const params = {};
    if (category) { sql += ' AND category = :category'; params.category = category; }
    sql += ' ORDER BY created_at DESC';
    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) { next(err); }
});

// Create / edit / delete — Administrator & Warden only.
router.post('/', allowRoles('Administrator', 'Warden'), async (req, res, next) => {
  try {
    const { title, body, category = 'General', audience = 'All residents' } = req.body;
    if (!title || !body) return res.status(400).json({ message: 'Title and message are required.' });
    if (!CATEGORIES.includes(category)) return res.status(400).json({ message: 'Invalid category.' });
    const [result] = await pool.query(
      `INSERT INTO notices (title, body, category, audience, posted_by, created_at)
       VALUES (:title, :body, :category, :audience, :posted_by, NOW())`,
      { title, body, category, audience, posted_by: req.user.name }
    );
    res.status(201).json({ id: result.insertId, message: 'Notice published.' });
  } catch (err) { next(err); }
});

router.put('/:id', allowRoles('Administrator', 'Warden'), async (req, res, next) => {
  try {
    const { title, body, category, audience } = req.body;
    await pool.query(
      'UPDATE notices SET title=:title, body=:body, category=:category, audience=:audience WHERE id=:id',
      { title, body, category, audience, id: req.params.id }
    );
    res.json({ message: 'Notice updated.' });
  } catch (err) { next(err); }
});

router.delete('/:id', allowRoles('Administrator', 'Warden'), async (req, res, next) => {
  try {
    await pool.query('DELETE FROM notices WHERE id = :id', { id: req.params.id });
    res.json({ message: 'Notice deleted.' });
  } catch (err) { next(err); }
});

module.exports = router;
