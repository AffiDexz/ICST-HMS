require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const cron = require('node-cron');

const app = express();

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());

// Serve uploaded receipt images
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use((req, _res, next) => {
  console.log(`${new Date().toISOString()}  ${req.method} ${req.originalUrl}`);
  next();
});

app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'ICST HMS API' }));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/students', require('./routes/students'));
app.use('/api/rooms', require('./routes/rooms'));
app.use('/api/hostels', require('./routes/hostels'));
app.use('/api/fee-structure', require('./routes/fee-structure'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/complaints', require('./routes/complaints'));
app.use('/api/fees', require('./routes/fees'));
app.use('/api/notices', require('./routes/notices'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/fee-reminders', require('./routes/fee-reminders'));
app.use('/api/users', require('./routes/users'));

// 404
app.use((req, res) => res.status(404).json({ message: `Route not found: ${req.originalUrl}` }));

// Central error handler
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ message: 'Something went wrong on the server.' });
});

// ---- Monthly fee-reminder scheduler ----
// Runs at 09:00 on the 1st of every month and generates reminders automatically.
const { generateReminders } = require('./routes/fee-reminders');
cron.schedule('0 9 1 * *', async () => {
  try {
    const n = await generateReminders();
    console.log(`[cron] Monthly fee reminders generated for ${n} student(s).`);
  } catch (e) {
    console.error('[cron] Fee reminder generation failed:', e.message);
  }
});

const PORT = process.env.PORT || 5000;

// One-time reconciliation: full payment is required, so no "Partial" status.
(async () => {
  try {
    const pool = require('./config/db');
    await pool.query("UPDATE fees SET status = 'Unpaid' WHERE status = 'Partial'");
    await pool.query("UPDATE students SET fee_status = 'Unpaid' WHERE fee_status = 'Partial'");
  } catch { /* db may not be ready yet; harmless */ }
})();

app.listen(PORT, () => console.log(`✓ ICST HMS API running on http://localhost:${PORT}`));
