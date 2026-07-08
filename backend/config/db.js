const mysql = require('mysql2/promise');
require('dotenv').config();

// Shared connection pool. Every route imports this and runs queries against it.
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'icst_hms',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  namedPlaceholders: true,
});

// Quick health check on boot so misconfiguration is obvious in the console.
pool.getConnection()
  .then((conn) => {
    console.log('✓ MySQL pool connected to database:', process.env.DB_NAME || 'icst_hms');
    conn.release();
  })
  .catch((err) => {
    console.error('✗ MySQL connection failed:', err.message);
    console.error('  Check your .env credentials and that the icst_hms database exists.');
  });

module.exports = pool;
