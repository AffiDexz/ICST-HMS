const express = require('express');
const pool = require('../config/db');
const { authRequired, allowRoles } = require('../middleware/auth');

const router = express.Router();
router.use(authRequired, allowRoles('Administrator', 'Warden'));

const COURSES = ['BAIT', 'HDIT', 'HDQS', 'ACCA', 'CBIT'];
const defaultFee = (c) => (c === 'BAIT' ? 5000 : 7000);

let ready = false;
async function ensure() {
  if (ready) return;
  await pool.query(`CREATE TABLE IF NOT EXISTS fee_structure (
    id INT AUTO_INCREMENT PRIMARY KEY,
    course VARCHAR(20) NOT NULL,
    year INT NOT NULL,
    amount DECIMAL(10,2) NOT NULL DEFAULT 0,
    UNIQUE KEY uq_course_year (course, year)
  )`);
  ready = true;
}

// GET /api/fee-structure?year=2026 — amounts per course for the year
router.get('/', async (req, res, next) => {
  try {
    await ensure();
    const year = Number(req.query.year) || new Date().getFullYear();
    const [rows] = await pool.query('SELECT course, amount FROM fee_structure WHERE year = :year', { year });
    const map = {};
    rows.forEach((r) => { map[r.course] = Number(r.amount); });
    res.json({ year, courses: COURSES.map((c) => ({ course: c, amount: map[c] ?? defaultFee(c) })) });
  } catch (err) { next(err); }
});

// PUT /api/fee-structure — upsert amounts for a year
router.put('/', async (req, res, next) => {
  try {
    await ensure();
    const year = Number(req.body.year) || new Date().getFullYear();
    const items = Array.isArray(req.body.courses) ? req.body.courses : [];
    for (const it of items) {
      if (!COURSES.includes(it.course)) continue;
      await pool.query(
        'INSERT INTO fee_structure (course, year, amount) VALUES (:c,:y,:a) ON DUPLICATE KEY UPDATE amount = :a',
        { c: it.course, y: year, a: Number(it.amount) || 0 }
      );
    }
    res.json({ message: `Fee structure saved for ${year}.` });
  } catch (err) { next(err); }
});

module.exports = router;
