const express = require('express');
const pool = require('../config/db');
const { authRequired } = require('../middleware/auth');

const router = express.Router();
router.use(authRequired);

// GET /api/dashboard/stats — role-aware payload.
router.get('/stats', async (req, res, next) => {
  try {
    const role = req.user.role;

    // ---------- STUDENT ----------
    if (role === 'Student') {
      const [[student]] = await pool.query('SELECT * FROM students WHERE email = :email', { email: req.user.email });
      if (!student) return res.json({ role, student: null });

      const [fees] = await pool.query('SELECT * FROM fees WHERE student_no = :no', { no: student.student_no });
      const due = fees.reduce((a, f) => a + Number(f.amount_due), 0);
      const paid = fees.reduce((a, f) => a + Number(f.amount_paid), 0);
      const [[myComplaints]] = await pool.query(
        'SELECT COUNT(*) AS total, SUM(status IN ("Pending","Under Review","In Progress")) AS open FROM complaints WHERE student_email = :e',
        { e: req.user.email }
      );
      const [[notices]] = await pool.query('SELECT COUNT(*) AS c FROM notices');
      const [[unread]] = await pool.query('SELECT COUNT(*) AS c FROM notifications WHERE user_email = :e AND is_read = 0', { e: req.user.email });

      return res.json({
        role,
        student: {
          name: student.name, student_no: student.student_no,
          block: student.block, room_no: student.room_no, fee_status: student.fee_status,
        },
        fees: { due, paid, outstanding: Math.max(0, due - paid) },
        complaints: { total: myComplaints.total || 0, open: Number(myComplaints.open) || 0 },
        notices: notices.c,
        unread: unread.c,
      });
    }

    // ---------- ADMIN / WARDEN (shared aggregates) ----------
    const [[students]] = await pool.query('SELECT COUNT(*) AS c FROM students');
    const [[hostels]]  = await pool.query('SELECT COUNT(*) AS c FROM hostels');
    const [[vacant]]   = await pool.query("SELECT COUNT(*) AS c FROM rooms WHERE status = 'Vacant'");
    const [[occupied]] = await pool.query("SELECT COUNT(*) AS c FROM rooms WHERE status = 'Occupied'");
    const [[collected]]= await pool.query('SELECT COALESCE(SUM(amount_paid),0) AS s FROM fees');
    const [[outstanding]] = await pool.query('SELECT COALESCE(SUM(amount_due - amount_paid),0) AS s FROM fees');
    const [complaintsByStatus] = await pool.query('SELECT status, COUNT(*) AS count FROM complaints GROUP BY status');
    const [complaintsByCategory] = await pool.query('SELECT category, COUNT(*) AS count FROM complaints GROUP BY category ORDER BY count DESC');
    const [noticesByCategory] = await pool.query('SELECT category, COUNT(*) AS count FROM notices GROUP BY category ORDER BY count DESC');
    const [occupancyByBlock] = await pool.query(
      `SELECT h.name AS block,
              ROUND(100 * SUM(r.status = 'Occupied') / NULLIF(COUNT(r.id),0)) AS occupancy
       FROM hostels h LEFT JOIN rooms r ON r.hostel_id = h.id
       GROUP BY h.id ORDER BY h.name`
    );

    res.json({
      role,
      kpis: {
        totalStudents: students.c,
        totalHostels: hostels.c,
        availableRooms: vacant.c,
        occupiedRooms: occupied.c,
        feeCollection: Number(collected.s),
        feeOutstanding: Number(outstanding.s),
        pendingComplaints: (complaintsByStatus.find((s) => s.status === 'Pending')?.count) || 0,
        totalNotices: noticesByCategory.reduce((a, n) => a + n.count, 0),
      },
      complaintsByStatus,
      complaintsByCategory,
      noticesByCategory,
      occupancyByBlock,
    });
  } catch (err) { next(err); }
});

module.exports = router;
