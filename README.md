# ICST Hostel Management System (HMS)

A full-stack web application for managing the **B20 student hostel** at the International Campus of Science and Technology (ICST). It handles student records, room and bed allocation, course-based fee management, complaints, notices, and analytics, with role-based access for administrators, wardens, and students.

Built as the **CMN211 – IT Project Management** deliverable.

---

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Key Features](#key-features)
- [System Roles](#system-roles)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Default Login Credentials](#default-login-credentials)
- [Database](#database)
- [API Overview](#api-overview)
- [Email Notifications](#email-notifications)
- [Troubleshooting](#troubleshooting)
- [Author](#author)

---

## Overview

The system models a real hostel: **B20**, which has **3 floors x 24 rooms = 72 rooms**, with **4 beds per room**. It manages **253 real students** across five courses (BAIT, HDIT, HDQS, ACCA, CBIT), tracks their room/bed allocation and hostel fees, and gives staff dashboards, reports, and communication tools.

The client is the hostel warden, **Mr. L. Thurshna**.

---

## Tech Stack

**Frontend**
- React 18 + Vite
- React Router
- Bootstrap 5 (styling base) + custom maroon/gold/navy theme
- Chart.js via `react-chartjs-2`
- `lucide-react` (icons)
- Axios (API client)

**Backend**
- Node.js + Express
- MySQL (`mysql2`)
- JWT authentication + `bcryptjs` password hashing
- `multer` (receipt photo uploads)
- `nodemailer` (email reminders/alerts)
- `node-cron` (scheduled monthly fee reminders)

**Database**
- MySQL (tested with XAMPP)

---

## Key Features

**Authentication & Access**
- Role-based login (Administrator, Warden, Student) with an animated login page.
- JWT-secured API; every route is guarded on both the server (role checks) and the client (route guards + role-filtered sidebar).
- "Forgot Password?" sends a reset request to admins/wardens by email.

**Dashboard**
- Admin/Warden: KPI cards (students, hostels, rooms, fee collection, complaints, notices, collection rate) that link to their pages, plus Notices-by-Category and Complaints-Summary breakdowns.
- Student: personal summary (room, hostel, fee status, pending amount) with an unpaid-fee alert.

**Student Management**
- Ordered by course group then ID number (BAIT -> HDIT B1/B2/B3 -> HDQS B1/B2 -> ACCA -> CBIT).
- Add / view / edit / remove students; click a student for full details.
- Staff can set a student's login password (emailed to the student). Password is never shown to students.
- Export the student register to PDF.

**Hostel & Room Management**
- Add hostels; floors and rooms are auto-generated (e.g. 3 floors x 24 rooms).
- Room Allocation: room map, allocate students to a specific room + bed, and drill into vacant/occupied rooms.
- Bed Allocation: 3-floor view, 4 beds per room, assign/remove students (max 4 per room enforced).

**Fee Management**
- Course-based fees: **BAIT = LKR 5,000**, all other courses = **LKR 7,000** (configurable).
- **Fee Structure** page: set the fee per course, per year (admin/warden).
- Record payments with a payment history log; click a student for their due summary and history.
- Full payment required - status is **Paid** or **Unpaid** (no partial).
- Students upload a **receipt photo** which marks their fee as Paid.
- **Send Due Emails** to all students with outstanding balances; export a fee report to PDF.

**Fee Reminders**
- Email the reminder message to **all students** or **unpaid only**.
- Automatic monthly reminders via a scheduled job.

**Complaints & Notices**
- Complaint lifecycle: Pending -> Under Review -> In Progress -> Resolved -> Closed, with staff assignment and remarks.
- Notice Board with categories (General, Hostel, Maintenance, Fee Reminder, Emergency, Events).

**Reports & Analytics**
- Monthly fee collection, room occupancy split, complaints by status, and student distribution by course - all from live data, with PDF export.

**Other**
- In-system notifications, student self-service profile editing (restricted fields), light/dark theme.

---

## System Roles

| Role | Access |
|------|--------|
| **Administrator** | Full access: all management, users, fee structure, reports. |
| **Warden** | Operational access: students, rooms, beds, fees, complaints, notices, reminders. |
| **Student** | Own dashboard, profile, fees (with receipt upload), complaints, notices, notifications. |

---

## Project Structure

```
icst-hms/
├── backend/
│   ├── config/            # MySQL connection pool
│   ├── middleware/        # auth (JWT verify + role guards)
│   ├── routes/            # auth, students, rooms, hostels, fees, fee-structure,
│   │                      # fee-reminders, complaints, notices, notifications,
│   │                      # reports, users, dashboard
│   ├── scripts/           # setup-db.js (creates + seeds the database)
│   ├── sql/               # schema.sql, seed.sql
│   ├── utils/             # mailer.js
│   ├── uploads/           # uploaded fee receipts
│   ├── .env.example
│   └── server.js
└── frontend/
    └── src/
        ├── api/           # axios client
        ├── components/    # Layout, Sidebar, Appbar, ui, StudentDetail, etc.
        ├── context/       # AuthContext
        ├── data/          # nav config
        ├── lib/           # print.js (PDF export helper)
        ├── pages/         # Dashboard, Students, Rooms, BedAllocation, Fees,
        │                  # FeeStructure, FeeReminders, Complaints, Notices,
        │                  # Reports, Users, MyProfile, Login, ...
        └── styles/        # theme.css
```

---

## Getting Started

### Prerequisites
- **Node.js** 18+ and npm
- **MySQL** running (e.g. via XAMPP)

### 1. Start MySQL
Open the XAMPP Control Panel and start **MySQL**.

### 2. Backend

```bash
cd backend
cp .env.example .env      # then edit .env (see below)
npm install
npm run db:setup          # creates and seeds the icst_hms database
npm run dev               # starts the API on http://localhost:5000
```

Wait for: `✓ ICST HMS API running on http://localhost:5000`
Health check: `http://localhost:5000/api/health`

> `npm run db:setup` **drops and recreates** the tables with fresh seed data. Re-run it only when the schema changes.

### 3. Frontend (new terminal)

```bash
cd frontend
npm install
npm run dev               # starts the app on http://localhost:5173
```

Open **http://localhost:5173** and sign in.

> **Windows note:** when changing to a different drive, use `cd /d "E:\path\to\icst-hms\backend"`.

---

## Environment Variables

Create `backend/.env` from `.env.example`:

```env
PORT=5000

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=            # blank for a default XAMPP MySQL
DB_NAME=icst_hms

JWT_SECRET=change_this_to_a_long_random_string
JWT_EXPIRES_IN=1d

CLIENT_ORIGIN=http://localhost:5173

# Email (optional). If left blank, emails are logged to the backend console.
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
MAIL_FROM=ICST Hostel <no-reply@icst.lk>
```

---

## Default Login Credentials

All accounts use the password **`hms@2026`**.

| Role | Email |
|------|-------|
| Administrator | `affan@icst.lk` |
| Warden | `warden@icst.lk` |
| Student | `602@icst.edu.lk` |
| Student | `009@icst.edu.lk` |
| Student | `604@icst.edu.lk` |

> Student login emails are generated from the registration number (e.g. `602@icst.edu.lk`). Additional student accounts can be created from **User Management** or by setting a password in **Student Details**.

---

## Database

Core tables: `users`, `hostels`, `rooms`, `students`, `fees`, `complaints`, `notices`, `notifications`, `fee_reminder_config`.
Two tables are created automatically on first use (no migration needed): `fee_structure` (per-course, per-year fees) and `fee_payments` (payment history).

Seed data includes **1 hostel (B20)**, **72 rooms**, and **253 students** across BAIT (100), HDIT (87), HDQS (37), ACCA (20), and CBIT (9).

---

## API Overview

Base URL: `http://localhost:5000/api`

| Area | Endpoints (examples) |
|------|----------------------|
| Auth | `POST /auth/login`, `GET /auth/me`, `POST /auth/forgot-password` |
| Dashboard | `GET /dashboard/stats` |
| Students | `GET/POST/PUT/DELETE /students`, `GET/PUT /students/me`, `POST /students/:id/allocate`, `POST /students/:id/password` |
| Hostels | `GET/POST/DELETE /hostels` |
| Rooms | `GET /rooms`, `GET /rooms/allocation` |
| Fees | `GET /fees`, `GET /fees/me`, `POST /fees/record`, `POST /fees/me/receipt`, `POST /fees/send-due-emails`, `GET /fees/history/:id` |
| Fee Structure | `GET/PUT /fee-structure` |
| Fee Reminders | `GET/PUT /fee-reminders/config`, `POST /fee-reminders/email-all` |
| Complaints | `GET/POST/PUT /complaints`, `PATCH /complaints/:id/manage` |
| Notices | `GET/POST/PUT/DELETE /notices` |
| Notifications | `GET /notifications/me`, `PATCH /notifications/read-all` |
| Reports | `GET /reports` |
| Users | `GET/POST /users` |

All routes except `POST /auth/login` and `POST /auth/forgot-password` require a valid JWT.

---

## Email Notifications

Password changes, forgot-password requests, fee reminders, and due alerts are sent via `nodemailer`. If SMTP is **not** configured in `.env`, these emails are **logged to the backend console** instead of being delivered - useful for development. Add real SMTP credentials to send actual emails.

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `EADDRINUSE: :5000` | An old backend is still running. Find it: `netstat -ano \| findstr :5000`, then `taskkill /PID <pid> /F`, and start again. |
| `ECONNREFUSED` / DB errors | Ensure MySQL is started in XAMPP and `.env` DB settings are correct (`DB_PASSWORD` is blank for default XAMPP). |
| "Unable to sign in. Is the API running?" | The backend isn't running or crashed. Check its terminal and confirm `http://localhost:5000/api/health` responds. |
| `Cannot find module ...` | Run `npm install` in the affected folder. |
| Frontend port busy | Vite will offer the next port (e.g. 5174); that's fine. |

---

## Author

**M. A. Mohamed Affan** - BSc (Hons) Information Technology, SLTC Research University (ICST Campus).
GitHub: [AffiDexz](https://github.com/AffiDexz) - LinkedIn: [mohamed-affan-dev](https://www.linkedin.com/in/mohamed-affan-dev)


---

*This project was developed for academic purposes.*