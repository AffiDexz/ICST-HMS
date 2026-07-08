const express = require('express');
const pool = require('../config/db');
const { authRequired } = require('../middleware/auth');

const router = express.Router();
router.use(authRequired);

// GET /api/visitors — optional ?search=
router.get('/', async (req, res, next) => {
  try {
    const { search = '' } = req.query;
    let sql = 'SELECT * FROM visitors WHERE 1=1';
    const params = {};
    if (search) { sql += ' AND (visitor_name LIKE :s OR visiting LIKE :s)'; params.s = `%${search}%`; }
    sql += ' ORDER BY time_in DESC';
    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// POST /api/visitors — register a check-in
router.post('/', async (req, res, next) => {
  try {
    const { visitor_name, visiting, relation } = req.body;
    if (!visitor_name || !visiting) {
      return res.status(400).json({ message: 'Visitor name and student are required.' });
    }
    const [result] = await pool.query(
      `INSERT INTO visitors (visitor_name, visiting, relation, time_in, status)
       VALUES (:visitor_name, :visiting, :relation, NOW(), 'On premises')`,
      { visitor_name, visiting, relation }
    );
    res.status(201).json({ id: result.insertId, message: 'Visitor registered.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
