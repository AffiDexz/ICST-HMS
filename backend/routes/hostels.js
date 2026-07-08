const express = require('express');
const pool = require('../config/db');
const { authRequired, allowRoles } = require('../middleware/auth');

const router = express.Router();
router.use(authRequired, allowRoles('Administrator', 'Warden'));

// GET /api/hostels — list hostels with room + occupancy counts
router.get('/', async (_req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT h.id, h.name, h.warden, h.floors,
              COUNT(r.id) AS total_rooms,
              COALESCE(SUM(r.status = 'Occupied'),0) AS occupied_rooms,
              COALESCE(SUM(r.status = 'Vacant'),0) AS vacant_rooms,
              COALESCE(SUM(r.beds),0) AS total_beds
       FROM hostels h LEFT JOIN rooms r ON r.hostel_id = h.id
       GROUP BY h.id ORDER BY h.name`
    );
    res.json(rows);
  } catch (err) { next(err); }
});

// POST /api/hostels — create a hostel and auto-generate its floors & rooms.
// body: { name, floors, rooms_per_floor, beds_per_room? }
router.post('/', async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    const floors = Number(req.body.floors) || 0;
    const perFloor = Number(req.body.rooms_per_floor) || 0;
    const beds = Number(req.body.beds_per_room) || 4;
    if (!name) return res.status(400).json({ message: 'Hostel name is required.' });
    if (floors < 1 || floors > 15) return res.status(400).json({ message: 'Floors must be between 1 and 15.' });
    if (perFloor < 1 || perFloor > 99) return res.status(400).json({ message: 'Rooms per floor must be between 1 and 99.' });

    const [[dup]] = await pool.query('SELECT id FROM hostels WHERE name = :name', { name });
    if (dup) return res.status(409).json({ message: 'A hostel with that name already exists.' });

    const total = floors * perFloor;
    const [result] = await pool.query(
      'INSERT INTO hostels (name, warden, floors, total_rooms) VALUES (:name, :warden, :floors, :total)',
      { name, warden: req.user.name, floors, total }
    );
    const hostelId = result.insertId;

    // Generate rooms. Floor 1 = ground (001..0NN); floor k = (k-1)*100 + 1..N.
    const values = [];
    const params = { hid: hostelId, beds };
    let idx = 0;
    for (let f = 1; f <= floors; f++) {
      const base = (f - 1) * 100;
      for (let i = 1; i <= perFloor; i++) {
        const roomNo = String(base + i).padStart(3, '0');
        values.push(`(:hid, :r${idx}, ${f}, :beds, 0, 'Vacant')`);
        params[`r${idx}`] = roomNo;
        idx++;
      }
    }
    await pool.query(`INSERT INTO rooms (hostel_id, room_no, floor, beds, occupied, status) VALUES ${values.join(',')}`, params);

    res.status(201).json({ id: hostelId, message: `Hostel "${name}" created with ${floors} floor(s) and ${total} rooms.` });
  } catch (err) { next(err); }
});

// DELETE /api/hostels/:id — remove a hostel (rooms cascade)
router.delete('/:id', async (req, res, next) => {
  try {
    const [[used]] = await pool.query(
      'SELECT COUNT(*) AS c FROM students s JOIN hostels h ON h.name = s.block WHERE h.id = :id AND s.room_no IS NOT NULL',
      { id: req.params.id }
    );
    if (used.c > 0) return res.status(409).json({ message: 'Cannot delete: students are still allocated to rooms in this hostel.' });
    await pool.query('DELETE FROM hostels WHERE id = :id', { id: req.params.id });
    res.json({ message: 'Hostel deleted.' });
  } catch (err) { next(err); }
});

module.exports = router;
