const express = require('express');
const pool = require('../config/db');
const { authRequired, allowRoles } = require('../middleware/auth');
const { sendMail } = require('../utils/mailer');

const router = express.Router();
router.use(authRequired, allowRoles('Administrator', 'Warden'));

// GET /api/fee-reminders/config
router.get('/config', async (_req, res, next) => {
  try {
    const [[cfg]] = await pool.query('SELECT * FROM fee_reminder_config WHERE id = 1');
    res.json(cfg || {});
  } catch (err) { next(err); }
});

// PUT /api/fee-reminders/config  { reminder_day, due_day, template }
router.put('/config', async (req, res, next) => {
  try {
    const { reminder_day, due_day, template } = req.body;
    await pool.query(
      `INSERT INTO fee_reminder_config (id, reminder_day, due_day, template)
       VALUES (1, :reminder_day, :due_day, :template)
       ON DUPLICATE KEY UPDATE reminder_day=:reminder_day, due_day=:due_day, template=:template`,
      { reminder_day: Number(reminder_day) || 1, due_day: Number(due_day) || 10, template: template || '' }
    );
    res.json({ message: 'Reminder settings saved.' });
  } catch (err) { next(err); }
});

// POST /api/fee-reminders/generate — create reminders for all students with unpaid/partial fees.
// Shared by the admin button and the monthly scheduler.
async function generateReminders() {
  const [[cfg]] = await pool.query('SELECT * FROM fee_reminder_config WHERE id = 1');
  const template = (cfg && cfg.template) ||
    'Dear Student, your hostel fee for this month is pending. Please complete payment before the due date.';

  // Students whose linked fee record is not fully paid.
  const [students] = await pool.query(
    `SELECT s.name, s.email
     FROM students s
     JOIN fees f ON f.student_no = s.student_no
     WHERE f.status IN ('Unpaid','Partial')`
  );

  let created = 0;
  for (const s of students) {
    await pool.query(
      `INSERT INTO notifications (user_email, title, message, type)
       VALUES (:email, 'Hostel Fee Reminder', :message, 'Fee Reminder')`,
      { email: s.email, message: template }
    );
    // Best-effort email (logs in dev if SMTP is not configured).
    try { await sendMail({ to: s.email, subject: 'ICST Hostel — Fee Reminder', text: template }); } catch (_) { /* ignore */ }
    created += 1;
  }
  return created;
}

router.post('/generate', async (_req, res, next) => {
  try {
    const count = await generateReminders();
    res.json({ message: `Fee reminders sent to ${count} student(s) with pending payments.`, count });
  } catch (err) { next(err); }
});

// POST /api/fee-reminders/email-all — email the reminder message to EVERY student
router.post('/email-all', async (_req, res, next) => {
  try {
    const [[cfg]] = await pool.query('SELECT * FROM fee_reminder_config WHERE id = 1');
    const template = (cfg && cfg.template) ||
      'Dear Student, your hostel fee for this month is pending. Please complete payment before the due date.';
    const [students] = await pool.query("SELECT name, email FROM students WHERE email IS NOT NULL AND email <> ''");
    let sent = 0;
    for (const s of students) {
      await pool.query(
        `INSERT INTO notifications (user_email, title, message, type)
         VALUES (:email, 'Hostel Fee Reminder', :message, 'Fee Reminder')`,
        { email: s.email, message: template });
      try { await sendMail({ to: s.email, subject: 'ICST Hostel — Fee Reminder', text: template }); } catch (_) { /* ignore */ }
      sent += 1;
    }
    res.json({ message: `Fee reminder emailed to all ${sent} students.`, count: sent });
  } catch (err) { next(err); }
});

module.exports = router;
module.exports.generateReminders = generateReminders;
