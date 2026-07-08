const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const pool = require('../config/db');
const { authRequired, allowRoles } = require('../middleware/auth');
const { sendMail } = require('../utils/mailer');

const router = express.Router();
router.use(authRequired);

// ---- receipt upload storage ----
const RECEIPT_DIR = path.join(__dirname, '..', 'uploads', 'receipts');
fs.mkdirSync(RECEIPT_DIR, { recursive: true });
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, RECEIPT_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    cb(null, `receipt_${req.user.id}_${Date.now()}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, /image\/(png|jpe?g|webp|gif)/.test(file.mimetype)),
});

async function myStudent(email) {
  const [s] = await pool.query('SELECT * FROM students WHERE email = :email', { email });
  return s[0] || null;
}

// Lazily create the payment-history ledger (no db:setup needed).
let paymentsReady = false;
async function ensurePayments() {
  if (paymentsReady) return;
  await pool.query(`CREATE TABLE IF NOT EXISTS fee_payments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_no VARCHAR(40) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    month_label VARCHAR(20),
    method VARCHAR(30) DEFAULT 'Cash',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_student (student_no)
  )`);
  paymentsReady = true;
}

/* ---------------- STUDENT ---------------- */
// GET /api/fees/me — student's own fees + summary
router.get('/me', allowRoles('Student'), async (req, res, next) => {
  try {
    const student = await myStudent(req.user.email);
    if (!student) return res.status(404).json({ message: 'No student profile linked to this account.' });
    const [rows] = await pool.query('SELECT * FROM fees WHERE student_no = :no ORDER BY id DESC', { no: student.student_no });
    const due = rows.reduce((a, f) => a + Number(f.amount_due), 0);
    const paid = rows.reduce((a, f) => a + Number(f.amount_paid), 0);
    res.json({ records: rows, outstanding: Math.max(0, due - paid), due, paid });
  } catch (err) { next(err); }
});

// GET /api/fees/me/history — student's own payment history
router.get('/me/history', allowRoles('Student'), async (req, res, next) => {
  try {
    await ensurePayments();
    const student = await myStudent(req.user.email);
    if (!student) return res.json([]);
    const [rows] = await pool.query('SELECT * FROM fee_payments WHERE student_no = :no ORDER BY created_at DESC', { no: student.student_no });
    res.json(rows);
  } catch (err) { next(err); }
});

// POST /api/fees/me/receipt — student uploads a payment receipt photo → marks Paid.
router.post('/me/receipt', allowRoles('Student'), upload.single('receipt'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Please attach a valid receipt image (JPG/PNG, up to 5 MB).' });
    const student = await myStudent(req.user.email);
    if (!student) return res.status(404).json({ message: 'No student profile linked to this account.' });
    const receiptPath = `/uploads/receipts/${req.file.filename}`;
    await pool.query(
      `UPDATE fees SET amount_paid = amount_due, status = 'Paid', receipt = :receipt
       WHERE student_no = :no AND status <> 'Paid'`,
      { receipt: receiptPath, no: student.student_no }
    );
    await pool.query("UPDATE students SET fee_status = 'Paid' WHERE id = :id", { id: student.id });
    res.json({ message: 'Receipt uploaded — your fee is now marked as Paid.', receipt: receiptPath });
  } catch (err) { next(err); }
});

/* ---------------- ADMIN / WARDEN ---------------- */
router.use(allowRoles('Administrator', 'Warden'));

// GET /api/fees — course-ordered list (joins students for course/block)
router.get('/', async (req, res, next) => {
  try {
    const { search = '', status = '' } = req.query;
    let sql = `SELECT f.*, s.course, s.batch, s.block, s.room_no, s.id AS student_id
               FROM fees f LEFT JOIN students s ON s.student_no = f.student_no WHERE 1=1`;
    const params = {};
    if (search) { sql += ' AND (f.student_name LIKE :s OR f.student_no LIKE :s)'; params.s = `%${search}%`; }
    if (status) { sql += ' AND f.status = :status'; params.status = status; }
    sql += ` ORDER BY CASE
      WHEN s.course='BAIT' THEN 1
      WHEN s.course='HDIT' AND s.batch='Batch-01' THEN 2
      WHEN s.course='HDIT' AND s.batch='Batch-02' THEN 3
      WHEN s.course='HDIT' AND s.batch='Batch-03' THEN 4
      WHEN s.course='HDQS' AND s.batch='Batch-01' THEN 5
      WHEN s.course='HDQS' AND s.batch='Batch-02' THEN 6
      WHEN s.course='ACCA' THEN 7
      WHEN s.course='CBIT' THEN 8 ELSE 9 END, s.student_no`;
    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) { next(err); }
});

router.get('/summary', async (_req, res, next) => {
  try {
    const [[row]] = await pool.query(
      `SELECT COALESCE(SUM(amount_paid),0) AS collected,
              COALESCE(SUM(amount_due - amount_paid),0) AS outstanding,
              ROUND(100 * SUM(amount_paid) / NULLIF(SUM(amount_due),0)) AS rate
       FROM fees`
    );
    res.json(row);
  } catch (err) { next(err); }
});

// POST /api/fees/record — record a payment against a student + log history
router.post('/record', async (req, res, next) => {
  try {
    await ensurePayments();
    const { student_no, amount, month_label = '', method = 'Cash' } = req.body;
    const amt = Number(amount) || 0;
    if (!student_no || amt <= 0) return res.status(400).json({ message: 'Student and a positive amount are required.' });
    await pool.query('INSERT INTO fee_payments (student_no, amount, month_label, method) VALUES (:no,:amt,:m,:me)',
      { no: student_no, amt, m: month_label, me: method });
    await pool.query(
      `UPDATE fees SET amount_paid = LEAST(amount_due, amount_paid + :amt),
        status = CASE WHEN amount_paid + :amt >= amount_due THEN 'Paid' ELSE 'Unpaid' END
       WHERE student_no = :no`, { amt, no: student_no });
    const [[f]] = await pool.query('SELECT status FROM fees WHERE student_no = :no ORDER BY id DESC LIMIT 1', { no: student_no });
    if (f) await pool.query('UPDATE students SET fee_status = :s WHERE student_no = :no', { s: f.status, no: student_no });
    res.json({ message: `Payment of LKR ${amt.toLocaleString()} recorded${month_label ? ' for ' + month_label : ''}.` });
  } catch (err) { next(err); }
});

// legacy single-fee pay (kept for the quick "collect full" action)
router.post('/:id/pay', async (req, res, next) => {
  try {
    await ensurePayments();
    const { amount } = req.body;
    const amt = Number(amount) || 0;
    const [[fee]] = await pool.query('SELECT student_no FROM fees WHERE id = :id', { id: req.params.id });
    await pool.query(
      `UPDATE fees SET amount_paid = LEAST(amount_due, amount_paid + :amt),
           status = CASE WHEN amount_paid + :amt >= amount_due THEN 'Paid' ELSE 'Unpaid' END
       WHERE id = :id`, { amt, id: req.params.id });
    if (fee) {
      await pool.query('INSERT INTO fee_payments (student_no, amount, month_label, method) VALUES (:no,:amt,:m,:me)',
        { no: fee.student_no, amt, m: 'Full settlement', me: 'Cash' });
      const [[f]] = await pool.query('SELECT status FROM fees WHERE id = :id', { id: req.params.id });
      if (f) await pool.query('UPDATE students SET fee_status = :s WHERE student_no = :no', { s: f.status, no: fee.student_no });
    }
    res.json({ message: 'Payment recorded.' });
  } catch (err) { next(err); }
});

// GET /api/fees/student/:id — fee records for one student (by student id)
router.get('/student/:id', async (req, res, next) => {
  try {
    const [[s]] = await pool.query('SELECT student_no FROM students WHERE id = :id', { id: req.params.id });
    if (!s) return res.json([]);
    const [rows] = await pool.query('SELECT * FROM fees WHERE student_no = :no ORDER BY id DESC', { no: s.student_no });
    res.json(rows);
  } catch (err) { next(err); }
});

// GET /api/fees/history/:id — payment history for one student (by student id)
router.get('/history/:id', async (req, res, next) => {
  try {
    await ensurePayments();
    const [[s]] = await pool.query('SELECT student_no FROM students WHERE id = :id', { id: req.params.id });
    if (!s) return res.json([]);
    const [rows] = await pool.query('SELECT * FROM fee_payments WHERE student_no = :no ORDER BY created_at DESC', { no: s.student_no });
    res.json(rows);
  } catch (err) { next(err); }
});

// POST /api/fees/send-due-emails — email everyone with an outstanding balance
router.post('/send-due-emails', async (_req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT f.student_name, (f.amount_due - f.amount_paid) AS balance, s.email
       FROM fees f JOIN students s ON s.student_no = f.student_no
       WHERE (f.amount_due - f.amount_paid) > 0 AND s.email IS NOT NULL AND s.email <> ''`);
    let sent = 0;
    for (const r of rows) {
      await sendMail({
        to: r.email,
        subject: 'Due Email Alert — Hostel Fee',
        text: `Dear ${r.student_name}, our records show an outstanding hostel fee of LKR ${Number(r.balance).toLocaleString()}. Please settle the full amount at the treasurer's office and upload your receipt. Thank you.`,
      });
      sent++;
    }
    res.json({ message: `Due Email Alert sent to ${sent} student(s) with outstanding payments.` });
  } catch (err) { next(err); }
});

module.exports = router;
