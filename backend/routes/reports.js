const express = require('express');
const pool = require('../config/db');
const { authRequired, allowRoles } = require('../middleware/auth');

const router = express.Router();
router.use(authRequired, allowRoles('Administrator', 'Warden'));

// GET /api/reports — analytics for the Reports page
router.get('/', async (_req, res, next) => {
  try {
    const [byCourse] = await pool.query(
      `SELECT course, COUNT(*) AS count FROM students GROUP BY course
       ORDER BY FIELD(course,'BAIT','HDIT','HDQS','ACCA','CBIT')`);
    const [occupancy] = await pool.query('SELECT status, COUNT(*) AS count FROM rooms GROUP BY status');
    const [complaints] = await pool.query('SELECT status, COUNT(*) AS count FROM complaints GROUP BY status');
    const [[fees]] = await pool.query(
      `SELECT COALESCE(SUM(amount_paid),0) AS collected,
              COALESCE(SUM(amount_due - amount_paid),0) AS outstanding FROM fees`);

    // Monthly collection from the payment ledger (empty table is fine).
    let monthly = [];
    try {
      const [m] = await pool.query(
        `SELECT DATE_FORMAT(created_at,'%Y-%m') AS month, SUM(amount) AS total
         FROM fee_payments GROUP BY month ORDER BY month`);
      monthly = m;
    } catch { monthly = []; }

    res.json({ byCourse, occupancy, complaints, fees, monthly });
  } catch (err) { next(err); }
});

module.exports = router;
