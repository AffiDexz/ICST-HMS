const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { authRequired } = require('../middleware/auth');
const { sendMail } = require('../utils/mailer');

const router = express.Router();

// POST /api/auth/forgot-password — student requests a reset; admins/wardens are notified
router.post('/forgot-password', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!email) return res.status(400).json({ message: 'Please enter your email so we can notify the administration.' });
    const [admins] = await pool.query("SELECT email FROM users WHERE role IN ('Administrator','Warden') AND status = 'Active'");
    const to = admins.map((a) => a.email).join(',');
    if (to) {
      await sendMail({
        to,
        subject: 'Password reset request',
        text: `A password reset has been requested for the student account: ${email}. Please review and reset their password from Student Management → Student Details.`,
      });
    }
    res.json({ message: 'Your request has been sent to the hostel administration. They will reset your password and email it to you shortly.' });
  } catch (err) { next(err); }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const [rows] = await pool.query('SELECT * FROM users WHERE email = :email LIMIT 1', { email });
    const user = rows[0];
    if (!user) {
      return res.status(401).json({ message: 'Incorrect email or password.' });
    }

    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) {
      return res.status(401).json({ message: 'Incorrect email or password.' });
    }

    if (user.status !== 'Active') {
      return res.status(403).json({ message: 'This account is inactive. Contact the administrator.' });
    }

    const payload = { id: user.id, name: user.name, email: user.email, role: user.role };
    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '1d',
    });

    res.json({ token, user: payload });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me  — returns the current signed-in user
router.get('/me', authRequired, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
