const express = require('express');
const pool = require('../config/db');
const { authRequired, allowRoles } = require('../middleware/auth');

const router = express.Router();
router.use(authRequired, allowRoles('Administrator', 'Warden'));

// GET /api/rooms — optional ?block=
router.get('/', async (req, res, next) => {
  try {
    const { block = '' } = req.query;
    let sql = `SELECT r.*, h.name AS block_name FROM rooms r JOIN hostels h ON h.id = r.hostel_id WHERE 1=1`;
    const params = {};
    if (block) { sql += ' AND h.name = :block'; params.block = block; }
    sql += ' ORDER BY h.name, r.floor, r.room_no';
    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) { next(err); }
});

router.get('/summary', async (_req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT status, COUNT(*) AS count FROM rooms GROUP BY status');
    res.json(rows);
  } catch (err) { next(err); }
});

// GET /api/rooms/allocation?block=Block A
// Returns rooms (with floor + 4 bed slots) and the student occupying each bed.
router.get('/allocation', async (req, res, next) => {
  try {
    const block = req.query.block || 'Block A';
    const letter = block.replace('Block ', '').trim();
    const [rooms] = await pool.query(
      'SELECT r.id, r.room_no, r.floor, r.beds FROM rooms r JOIN hostels h ON h.id = r.hostel_id WHERE h.name = :block ORDER BY r.floor, r.room_no',
      { block }
    );
    const [students] = await pool.query(
      'SELECT id, name, student_no, room_no, bed_no FROM students WHERE block = :block AND room_no IS NOT NULL',
      { block }
    );
    // build bed slots per room
    const result = rooms.map((r) => {
      const num = r.room_no.replace(`${letter}-`, '');
      const beds = [1, 2, 3, 4].map((bed) => {
        const s = students.find((st) => st.room_no === num && st.bed_no === bed);
        return { bed_no: bed, student: s ? { id: s.id, name: s.name, student_no: s.student_no } : null };
      });
      return { id: r.id, room_no: r.room_no, room_num: num, floor: r.floor, beds };
    });
    res.json({ block, rooms: result });
  } catch (err) { next(err); }
});

module.exports = router;
