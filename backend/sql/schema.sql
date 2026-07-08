-- ============================================================
--  ICST Hostel Management System — MySQL Schema
--  Roles: Administrator, Warden, Student  (Parent removed)
--  Visitor & Outpass modules removed.
-- ============================================================

CREATE DATABASE IF NOT EXISTS icst_hms
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE icst_hms;

-- Drop in dependency-safe order for clean re-runs
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS fee_reminder_config;
DROP TABLE IF EXISTS fees;
DROP TABLE IF EXISTS complaints;
DROP TABLE IF EXISTS notices;
DROP TABLE IF EXISTS rooms;
DROP TABLE IF EXISTS students;
DROP TABLE IF EXISTS hostels;
DROP TABLE IF EXISTS users;

-- ---------- Users (portal accounts) ----------
CREATE TABLE users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(120) NOT NULL,
  email         VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role          ENUM('Administrator','Warden','Student') NOT NULL DEFAULT 'Student',
  status        ENUM('Active','Inactive') NOT NULL DEFAULT 'Active',
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------- Hostels (blocks) ----------
CREATE TABLE hostels (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(60) NOT NULL,
  warden      VARCHAR(120),
  floors      INT DEFAULT 3,
  total_rooms INT DEFAULT 0
);

-- ---------- Rooms ----------
CREATE TABLE rooms (
  id        INT AUTO_INCREMENT PRIMARY KEY,
  hostel_id INT NOT NULL,
  room_no   VARCHAR(20) NOT NULL,
  floor     INT NOT NULL DEFAULT 1,
  beds      INT DEFAULT 4,
  occupied  INT DEFAULT 0,
  status    ENUM('Vacant','Partial','Occupied') NOT NULL DEFAULT 'Vacant',
  FOREIGN KEY (hostel_id) REFERENCES hostels(id) ON DELETE CASCADE
);

-- ---------- Students ----------
-- `email` is the university email and links a student record to its login in `users`.
CREATE TABLE students (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(120) NOT NULL,
  student_no VARCHAR(40) NOT NULL UNIQUE,
  contact    VARCHAR(40),
  email      VARCHAR(160) NOT NULL UNIQUE,
  block      VARCHAR(20),
  room_no    VARCHAR(20),
  bed_no     INT NULL,
  course     VARCHAR(20) DEFAULT 'HDIT',
  batch      VARCHAR(10),
  fee_status ENUM('Paid','Unpaid','Partial') DEFAULT 'Unpaid',
  term       VARCHAR(40) DEFAULT 'Semester 2 · 2026',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------- Complaints ----------
-- `student_email` is the owner (student login) so students only see their own.
CREATE TABLE complaints (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  ticket_no     VARCHAR(20) NOT NULL UNIQUE,
  issue         VARCHAR(200) NOT NULL,
  description   TEXT,
  raised_by     VARCHAR(160),
  student_email VARCHAR(160),
  category      ENUM('Electrical','Plumbing','Carpentry','Network','Sanitation','Other') DEFAULT 'Other',
  priority      ENUM('Low','Medium','High') DEFAULT 'Medium',
  status        ENUM('Pending','Under Review','In Progress','Resolved','Closed') DEFAULT 'Pending',
  assigned_to   VARCHAR(120),
  remarks       TEXT,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ---------- Notices ----------
CREATE TABLE notices (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  title      VARCHAR(160) NOT NULL,
  body       TEXT NOT NULL,
  category   ENUM('General','Hostel','Maintenance','Fee Reminder','Emergency','Events') DEFAULT 'General',
  audience   VARCHAR(60) DEFAULT 'All residents',
  posted_by  VARCHAR(120),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------- Fees ----------
CREATE TABLE fees (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  student_name VARCHAR(120) NOT NULL,
  student_no   VARCHAR(40) NOT NULL,
  term         VARCHAR(40) DEFAULT 'Semester 2 · 2026',
  amount_due   DECIMAL(10,2) DEFAULT 0,
  amount_paid  DECIMAL(10,2) DEFAULT 0,
  due_date     DATE NULL,
  receipt      VARCHAR(255) NULL,
  status       ENUM('Paid','Unpaid','Partial') DEFAULT 'Unpaid'
);

-- ---------- Notifications (in-system alerts, incl. fee reminders) ----------
CREATE TABLE notifications (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_email VARCHAR(160) NOT NULL,
  title      VARCHAR(160) NOT NULL,
  message    TEXT NOT NULL,
  type       ENUM('Fee Reminder','General','Complaint','System') DEFAULT 'General',
  is_read    TINYINT(1) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------- Fee reminder configuration (single row) ----------
CREATE TABLE fee_reminder_config (
  id           INT PRIMARY KEY DEFAULT 1,
  reminder_day INT DEFAULT 1,
  due_day      INT DEFAULT 10,
  template     TEXT
);
