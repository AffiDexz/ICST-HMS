const nodemailer = require('nodemailer');

// If SMTP env vars are set, real emails are sent. Otherwise the message is
// logged to the console so the reminder flow works in development without a
// mail server.
let transporter = null;
if (process.env.SMTP_HOST) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: String(process.env.SMTP_SECURE) === 'true',
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
}

async function sendMail({ to, subject, text }) {
  const from = process.env.MAIL_FROM || 'ICST Hostel <no-reply@icst.lk>';
  if (!transporter) {
    console.log(`[email:dev] to=${to} | ${subject} | ${text}`);
    return { delivered: false, logged: true };
  }
  await transporter.sendMail({ from, to, subject, text });
  return { delivered: true };
}

module.exports = { sendMail };
