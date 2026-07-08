const express = require('express');
const pool = require('../config/db');
const { authRequired, allowRoles } = require('../middleware/auth');

const router = express.Router();
router.use(authRequired);

const STATUSES = ['Pending', 'Under Review', 'In Progress', 'Resolved', 'Closed'];
// A student may only edit their complaint while it is still early in the workflow.
const STUDENT_EDITABLE = ['Pending', 'Under Review'];

function isStaff(role) { return role === 'Administrator' || role === 'Warden'; }

// GET /api/complaints — staff see all (with filters); students see only their own.
router.get('/', async (req, res, next) => {
  try {
    const { search = '', status = '', category = '' } = req.query;
    let sql = 'SELECT * FROM complaints WHERE 1=1';
    const params = {};
    if (!isStaff(req.user.role)) {
      sql += ' AND student_email = :me';
      params.me = req.user.email;
    }
    if (search) { sql += ' AND (ticket_no LIKE :s OR issue LIKE :s OR raised_by LIKE :s)'; params.s = `%${search}%`; }
    if (status) { sql += ' AND status = :status'; params.status = status; }
    if (category) { sql += ' AND category = :category'; params.category = category; }
    sql += ' ORDER BY id DESC';
    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) { next(err); }
});

// POST /api/complaints — any authenticated user can raise a complaint.
router.post('/', async (req, res, next) => {
  try {
    const { issue, description = '', category = 'Other', priority = 'Medium' } = req.body;
    if (!issue) return res.status(400).json({ message: 'Please describe the issue.' });
    const ticket_no = 'CMP-' + Math.floor(1000 + Math.random() * 9000);
    const raised_by = req.user.name;
    const student_email = isStaff(req.user.role) ? null : req.user.email;
    const [result] = await pool.query(
      `INSERT INTO complaints (ticket_no, issue, description, raised_by, student_email, category, priority, status)
       VALUES (:ticket_no, :issue, :description, :raised_by, :student_email, :category, :priority, 'Pending')`,
      { ticket_no, issue, description, raised_by, student_email, category, priority }
    );
    res.status(201).json({ id: result.insertId, ticket_no, message: 'Complaint submitted.' });
  } catch (err) { next(err); }
});

// PUT /api/complaints/:id — a student edits their own complaint (issue/description/category)
// only while it is still Pending / Under Review.
router.put('/:id', async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM complaints WHERE id = :id', { id: req.params.id });
    const c = rows[0];
    if (!c) return res.status(404).json({ message: 'Complaint not found.' });

    if (!isStaff(req.user.role)) {
      if (c.student_email !== req.user.email) return res.status(403).json({ message: 'You can only edit your own complaints.' });
      if (!STUDENT_EDITABLE.includes(c.status)) return res.status(403).json({ message: 'This complaint can no longer be edited.' });
    }
    const { issue = c.issue, description = c.description, category = c.category, priority = c.priority } = req.body;
    await pool.query(
      'UPDATE complaints SET issue=:issue, description=:description, category=:category, priority=:priority WHERE id=:id',
      { issue, description, category, priority, id: req.params.id }
    );
    res.json({ message: 'Complaint updated.' });
  } catch (err) { next(err); }
});

// --- Staff-only actions: status / assign / remarks ---
router.patch('/:id/status', allowRoles('Administrator', 'Warden'), async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!STATUSES.includes(status)) return res.status(400).json({ message: 'Invalid status.' });
    await pool.query('UPDATE complaints SET status = :status WHERE id = :id', { status, id: req.params.id });
    res.json({ message: 'Status updated.' });
  } catch (err) { next(err); }
});

router.patch('/:id/manage', allowRoles('Administrator', 'Warden'), async (req, res, next) => {
  try {
    const { assigned_to = null, remarks = null, status } = req.body;
    const fields = ['assigned_to = :assigned_to', 'remarks = :remarks'];
    const params = { assigned_to, remarks, id: req.params.id };
    if (status && STATUSES.includes(status)) { fields.push('status = :status'); params.status = status; }
    await pool.query(`UPDATE complaints SET ${fields.join(', ')} WHERE id = :id`, params);
    res.json({ message: 'Complaint updated.' });
  } catch (err) { next(err); }
});

module.exports = router;
