const { Pool } = require('pg');

const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT || '5432', 10),
  database: process.env.DB_NAME     || 'auth_db',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || '',

  // Connection pool settings
  max: 20,                // maximum pool size
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Verify connectivity on startup
pool.connect((err, client, release) => {
  if (err) {
    console.error('❌  Failed to connect to PostgreSQL:', err.message);
    process.exit(1);
  }
  console.log('✅  PostgreSQL connected successfully');
  release();
});

module.exports = pool;
