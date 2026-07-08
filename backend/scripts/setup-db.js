/*
 * One-command database setup.
 * Runs schema.sql then seed.sql against your MySQL server.
 *
 *   npm run db:setup
 *
 * Reads credentials from .env (DB_HOST, DB_USER, DB_PASSWORD, DB_PORT).
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

(async () => {
  const schema = fs.readFileSync(path.join(__dirname, '..', 'sql', 'schema.sql'), 'utf8');
  const seed = fs.readFileSync(path.join(__dirname, '..', 'sql', 'seed.sql'), 'utf8');

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
  });

  try {
    console.log('Running schema.sql …');
    await conn.query(schema);
    console.log('Running seed.sql …');
    await conn.query(seed);
    console.log('✓ Database created and seeded. Login with any seeded account, password: hms@2026');
  } catch (err) {
    console.error('✗ Setup failed:', err.message);
    process.exitCode = 1;
  } finally {
    await conn.end();
  }
})();
