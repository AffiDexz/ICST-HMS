const express = require('express');
const pool = require('../config/db');
const { authRequired } = require('../middleware/auth');

const router = express.Router();
router.use(authRequired);

// GET /api/outpass — optional ?search= &status=
router.get('/', async (req, res, next) => {
  try {
    const { search = '', status = '' } = req.query;
    let sql = 'SELECT * FROM outpass WHERE 1=1';
    const params = {};
    if (search) { sql += ' AND (request_no LIKE :s OR student LIKE :s OR reason LIKE :s)'; params.s = `%${search}%`; }
    if (status) { sql += ' AND status = :status'; params.status = status; }
    sql += ' ORDER BY id DESC';
    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/outpass/:id/decision  { status: 'Approved' | 'Rejected' }
router.patch('/:id/decision', async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ message: 'Decision must be Approved or Rejected.' });
    }
    await pool.query('UPDATE outpass SET status = :status WHERE id = :id',
      { status, id: req.params.id });
    res.json({ message: `Outpass ${status.toLowerCase()}.` });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
