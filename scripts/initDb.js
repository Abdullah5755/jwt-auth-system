require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const pool = require('../src/config/database');

async function initDb() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // ── Users ─────────────────────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
        email        VARCHAR(255) UNIQUE NOT NULL,
        password     VARCHAR(255) NOT NULL,
        name         VARCHAR(255) NOT NULL,
        created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
        updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
      );
    `);

    // ── Refresh Tokens ────────────────────────────────────────────────────────
    // Storing tokens allows us to invalidate them on logout or rotation.
    await client.query(`
      CREATE TABLE IF NOT EXISTS refresh_tokens (
        id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id      UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token        TEXT        UNIQUE NOT NULL,
        expires_at   TIMESTAMPTZ  NOT NULL,
        revoked      BOOLEAN      NOT NULL DEFAULT FALSE,
        created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
      );
    `);

    // Index for fast token look-ups
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_refresh_tokens_token
        ON refresh_tokens(token);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_id
        ON refresh_tokens(user_id);
    `);

    // auto-update updated_at on users
    await client.query(`
      CREATE OR REPLACE FUNCTION update_updated_at_column()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = NOW();
        RETURN NEW;
      END;
      $$ language 'plpgsql';
    `);

    await client.query(`
      DROP TRIGGER IF EXISTS update_users_updated_at ON users;
      CREATE TRIGGER update_users_updated_at
        BEFORE UPDATE ON users
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    `);

    await client.query('COMMIT');
    console.log('✅  Database tables initialised successfully');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌  Database initialisation failed:', err.message);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

initDb().catch(() => process.exit(1));
