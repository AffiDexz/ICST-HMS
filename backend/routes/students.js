const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { sendMail } = require('../utils/mailer');
const { authRequired, allowRoles } = require('../middleware/auth');

const router = express.Router();
router.use(authRequired);

// Course-based hostel fee: BAIT = 5,000, every other course = 7,000.
async function feeForCourse(course) {
  try {
    const [[row]] = await pool.query(
      'SELECT amount FROM fee_structure WHERE course = :c AND year = :y',
      { c: course, y: new Date().getFullYear() });
    if (row) return Number(row.amount);
  } catch { /* table may not exist yet */ }
  return String(course).toUpperCase() === 'BAIT' ? 5000 : 7000;
}

// GET /api/students/me — the logged-in student's own record
router.get('/me', allowRoles('Student'), async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM students WHERE email = :email', { email: req.user.email });
    if (!rows[0]) return res.status(404).json({ message: 'No student profile is linked to this account.' });
    res.json(rows[0]);
  } catch (err) { next(err); }
});

// PUT /api/students/me — a student updates only their own editable details.
// Hostel block, room, bed, term and fee status can NOT be changed here.
router.put('/me', allowRoles('Student'), async (req, res, next) => {
  try {
    const { name, contact } = req.body;
    if (!name || !name.trim()) return res.status(400).json({ message: 'Name cannot be empty.' });
    await pool.query('UPDATE students SET name = :name, contact = :contact WHERE email = :email',
      { name: name.trim(), contact: contact || null, email: req.user.email });
    // keep the login display name in sync
    await pool.query('UPDATE users SET name = :name WHERE email = :email', { name: name.trim(), email: req.user.email });
    res.json({ message: 'Profile updated.' });
  } catch (err) { next(err); }
});

// ---- Administrator / Warden only ----
router.use(allowRoles('Administrator', 'Warden'));

router.get('/', async (req, res, next) => {
  try {
    const { search = '', feeStatus = '' } = req.query;
    let sql = 'SELECT * FROM students WHERE 1=1';
    const params = {};
    if (search) { sql += ' AND (name LIKE :s OR student_no LIKE :s OR email LIKE :s)'; params.s = `%${search}%`; }
    if (feeStatus) { sql += ' AND fee_status = :fee'; params.fee = feeStatus; }
    sql += ' ORDER BY name';
    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) { next(err); }
});

// GET /api/students/unassigned — students without a bed (for allocation)
router.get('/unassigned', async (_req, res, next) => {
  try {
    const [rows] = await pool.query("SELECT id, name, student_no FROM students WHERE bed_no IS NULL OR room_no IS NULL OR room_no = '' ORDER BY name");
    res.json(rows);
  } catch (err) { next(err); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM students WHERE id = :id', { id: req.params.id });
    if (!rows[0]) return res.status(404).json({ message: 'Student not found.' });
    res.json(rows[0]);
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  try {
    const { name, student_no, contact, email, block, room_no, course = 'HDIT', batch = null, fee_status = 'Unpaid' } = req.body;
    if (!name || !student_no || !email) return res.status(400).json({ message: 'Name, student number and university email are required.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ message: 'Please provide a valid university email.' });
    const [result] = await pool.query(
      `INSERT INTO students (name, student_no, contact, email, block, room_no, course, batch, fee_status, term)
       VALUES (:name, :student_no, :contact, :email, :block, :room_no, :course, :batch, :fee_status, 'Semester 2 · 2026')`,
      { name, student_no, contact, email, block, room_no, course, batch, fee_status }
    );
    // Auto-create the fee record from the course fee (BAIT 5,000 / others 7,000).
    const due = await feeForCourse(course);
    const paid = fee_status === 'Paid' ? due : fee_status === 'Partial' ? Math.round(due / 2) : 0;
    await pool.query(
      `INSERT INTO fees (student_name, student_no, amount_due, amount_paid, status)
       VALUES (:name, :no, :due, :paid, :status)`,
      { name, no: student_no, due, paid, status: fee_status }
    );
    res.status(201).json({ id: result.insertId, message: `Student added — hostel fee set to LKR ${due.toLocaleString()} (${course}).` });
  } catch (err) { next(err); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const { name, contact, email, block, room_no, course, batch, fee_status } = req.body;
    await pool.query(
      `UPDATE students SET name=:name, contact=:contact, email=:email,
       block=:block, room_no=:room_no, course=:course, batch=:batch, fee_status=:fee_status WHERE id=:id`,
      { name, contact, email, block, room_no, course, batch, fee_status, id: req.params.id }
    );
    // Keep the fee amount aligned with the course.
    await pool.query('UPDATE fees SET amount_due = :due WHERE student_no = :no',
      { due: await feeForCourse(course), no: req.body.student_no || null });
    res.json({ message: 'Student updated.' });
  } catch (err) { next(err); }
});

// POST /api/students/:id/allocate  { block, room_no, bed_no }
// Enforces max 4 students per room and that the bed is free.
router.post('/:id/allocate', async (req, res, next) => {
  try {
    const { block, room_no, bed_no } = req.body;
    if (!block || !room_no || !bed_no) return res.status(400).json({ message: 'Block, room and bed are required.' });
    if (bed_no < 1 || bed_no > 4) return res.status(400).json({ message: 'Bed number must be between 1 and 4.' });

    const [[occ]] = await pool.query(
      'SELECT COUNT(*) AS c FROM students WHERE block = :block AND room_no = :room AND id <> :id',
      { block, room: room_no, id: req.params.id }
    );
    if (occ.c >= 4) return res.status(409).json({ message: 'This room is full (4 students maximum).' });

    const [[taken]] = await pool.query(
      'SELECT COUNT(*) AS c FROM students WHERE block = :block AND room_no = :room AND bed_no = :bed AND id <> :id',
      { block, room: room_no, bed: bed_no, id: req.params.id }
    );
    if (taken.c > 0) return res.status(409).json({ message: `Bed ${bed_no} in this room is already taken.` });

    await pool.query('UPDATE students SET block=:block, room_no=:room, bed_no=:bed WHERE id=:id',
      { block, room: room_no, bed: bed_no, id: req.params.id });
    await syncRoom(block, room_no);
    res.json({ message: 'Student allocated.' });
  } catch (err) { next(err); }
});

// POST /api/students/:id/deallocate — free the student's bed
router.post('/:id/deallocate', async (req, res, next) => {
  try {
    const [[s]] = await pool.query('SELECT block, room_no FROM students WHERE id = :id', { id: req.params.id });
    await pool.query("UPDATE students SET room_no = NULL, bed_no = NULL WHERE id = :id", { id: req.params.id });
    if (s) await syncRoom(s.block, s.room_no);
    res.json({ message: 'Student removed from room.' });
  } catch (err) { next(err); }
});

// Keep rooms.occupied / status in sync with student allocations.
async function syncRoom(block, room_no) {
  if (!room_no) return;
  const [[cnt]] = await pool.query(
    'SELECT COUNT(*) AS c FROM students WHERE block = :block AND room_no = :room',
    { block, room: room_no }
  );
  const status = cnt.c >= 4 ? 'Occupied' : cnt.c > 0 ? 'Partial' : 'Vacant';
  await pool.query(
    `UPDATE rooms r JOIN hostels h ON h.id = r.hostel_id
     SET r.occupied = :c, r.status = :status
     WHERE h.name = :block AND r.room_no = :room`,
    { c: cnt.c, status, block, room: room_no }
  );
}

router.delete('/:id', async (req, res, next) => {
  try {
    await pool.query('DELETE FROM students WHERE id = :id', { id: req.params.id });
    res.json({ message: 'Student removed.' });
  } catch (err) { next(err); }
});

// POST /api/students/:id/password — warden/admin sets a student's login password and emails them
router.post('/:id/password', async (req, res, next) => {
  try {
    const password = String(req.body.password || '');
    if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    const [[s]] = await pool.query('SELECT name, email FROM students WHERE id = :id', { id: req.params.id });
    if (!s) return res.status(404).json({ message: 'Student not found.' });
    const hash = await bcrypt.hash(password, 10);
    const [[u]] = await pool.query('SELECT id FROM users WHERE email = :email', { email: s.email });
    if (u) {
      await pool.query('UPDATE users SET password_hash = :h WHERE email = :email', { h: hash, email: s.email });
    } else {
      await pool.query("INSERT INTO users (name, email, password_hash, role, status) VALUES (:n,:e,:h,'Student','Active')",
        { n: s.name, e: s.email, h: hash });
    }
    await sendMail({
      to: s.email,
      subject: 'Your ICST Hostel account password was changed',
      text: `Dear ${s.name}, your ICST Hostel account password has been updated by the administration. Your new password is: ${password}\nPlease sign in and keep it secure.`,
    });
    res.json({ message: `Password updated and a change-password email was sent to ${s.email}.` });
  } catch (err) { next(err); }
});

module.exports = router;
