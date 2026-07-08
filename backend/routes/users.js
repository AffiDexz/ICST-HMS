const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { authRequired, allowRoles } = require('../middleware/auth');

const router = express.Router();
router.use(authRequired);

// GET /api/users — admin only (never returns password hashes)
router.get('/', allowRoles('Administrator'), async (req, res, next) => {
  try {
    const { search = '', role = '' } = req.query;
    let sql = 'SELECT id, name, email, role, status FROM users WHERE 1=1';
    const params = {};
    if (search) { sql += ' AND (name LIKE :s OR email LIKE :s)'; params.s = `%${search}%`; }
    if (role)   { sql += ' AND role = :role'; params.role = role; }
    sql += ' ORDER BY name';
    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) { next(err); }
});

// POST /api/users — invite/create a user (admin only)
router.post('/', allowRoles('Administrator'), async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const role = req.body.role || 'Student';
    const password = req.body.password || 'hms@2026';
    if (!name || !email) return res.status(400).json({ message: 'Name and email are required.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ message: 'Please provide a valid email.' });
    if (!['Administrator', 'Warden', 'Student'].includes(role)) return res.status(400).json({ message: 'Invalid role.' });
    const [[dup]] = await pool.query('SELECT id FROM users WHERE email = :email', { email });
    if (dup) return res.status(409).json({ message: 'A user with that email already exists.' });
    const hash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (name, email, password_hash, role, status) VALUES (:name, :email, :hash, :role, :status)',
      { name, email, hash, role, status: 'Active' }
    );
    res.status(201).json({ id: result.insertId, message: `User invited. Temporary password: ${password}` });
  } catch (err) { next(err); }
});

module.exports = router;
