const bcrypt      = require('bcrypt');
const jwt         = require('jsonwebtoken');
const pool        = require('../config/database');
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  refreshTokenExpiresAt,
} = require('../config/jwt');

const BCRYPT_ROUNDS = 12;

// ─────────────────────────────────────────────────────────────────────────────
// Helper: validate email format
// ─────────────────────────────────────────────────────────────────────────────
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/auth/register
// ─────────────────────────────────────────────────────────────────────────────
async function register(req, res) {
  const { name, email, password } = req.body;

  // ── Input validation ──────────────────────────────────────────────────────
  const errors = [];
  if (!name   || name.trim().length < 2)    errors.push('name must be at least 2 characters');
  if (!email  || !isValidEmail(email))       errors.push('a valid email is required');
  if (!password || password.length < 8)      errors.push('password must be at least 8 characters');

  if (errors.length) {
    return res.status(400).json({ error: 'VALIDATION_ERROR', messages: errors });
  }

  try {
    // ── Duplicate check ───────────────────────────────────────────────────────
    const existing = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email.toLowerCase()]
    );
    if (existing.rows.length) {
      return res.status(409).json({
        error: 'EMAIL_IN_USE',
        message: 'An account with this email already exists',
      });
    }

    // ── Hash password ──────────────────────────────────────────────────────────
    const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);

    // ── Persist user ──────────────────────────────────────────────────────────
    const result = await pool.query(
      `INSERT INTO users (email, password, name)
       VALUES ($1, $2, $3)
       RETURNING id, email, name, created_at`,
      [email.toLowerCase(), hashedPassword, name.trim()]
    );
    const user = result.rows[0];

    return res.status(201).json({
      message: 'Account created successfully',
      user: { id: user.id, email: user.email, name: user.name, createdAt: user.created_at },
    });
  } catch (err) {
    console.error('register error:', err);
    return res.status(500).json({ error: 'SERVER_ERROR', message: 'Registration failed' });
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/auth/login
// ─────────────────────────────────────────────────────────────────────────────
async function login(req, res) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: 'email and password are required',
    });
  }

  try {
    // ── Fetch user ────────────────────────────────────────────────────────────
    const result = await pool.query(
      'SELECT id, email, name, password FROM users WHERE email = $1',
      [email.toLowerCase()]
    );

    const user = result.rows[0];

    // Use a constant-time compare even for the "no user" path to prevent
    // user enumeration via timing attacks.
    const passwordMatch = user
      ? await bcrypt.compare(password, user.password)
      : await bcrypt.compare(password, '$2b$12$dummyhashtopreventtimingattack000');

    if (!user || !passwordMatch) {
      return res.status(401).json({
        error: 'INVALID_CREDENTIALS',
        message: 'Email or password is incorrect',
      });
    }

    // ── Issue tokens ──────────────────────────────────────────────────────────
    const accessToken  = signAccessToken(user);
    const refreshToken = signRefreshToken(user);

    // Persist the refresh token so we can revoke it later
    await pool.query(
      `INSERT INTO refresh_tokens (user_id, token, expires_at)
       VALUES ($1, $2, $3)`,
      [user.id, refreshToken, refreshTokenExpiresAt()]
    );

    return res.status(200).json({
      message: 'Login successful',
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: process.env.ACCESS_TOKEN_EXPIRY || '15m',
    });
  } catch (err) {
    console.error('login error:', err);
    return res.status(500).json({ error: 'SERVER_ERROR', message: 'Login failed' });
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/auth/me  (protected)
// ─────────────────────────────────────────────────────────────────────────────
async function getMe(req, res) {
  // req.user is set by the authenticate middleware
  try {
    const result = await pool.query(
      'SELECT id, email, name, created_at, updated_at FROM users WHERE id = $1',
      [req.user.id]
    );

    const user = result.rows[0];
    if (!user) {
      return res.status(404).json({ error: 'USER_NOT_FOUND', message: 'User no longer exists' });
    }

    return res.status(200).json({
      user: {
        id:        user.id,
        email:     user.email,
        name:      user.name,
        createdAt: user.created_at,
        updatedAt: user.updated_at,
      },
    });
  } catch (err) {
    console.error('getMe error:', err);
    return res.status(500).json({ error: 'SERVER_ERROR', message: 'Could not retrieve user' });
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/auth/refresh
// ─────────────────────────────────────────────────────────────────────────────
async function refreshAccessToken(req, res) {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(400).json({
      error: 'MISSING_REFRESH_TOKEN',
      message: 'refreshToken is required in the request body',
    });
  }

  try {
    // ── Verify JWT signature & expiry ─────────────────────────────────────────
    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch (err) {
      if (err instanceof jwt.TokenExpiredError) {
        return res.status(401).json({
          error: 'REFRESH_TOKEN_EXPIRED',
          message: 'Refresh token has expired. Please log in again.',
        });
      }
      return res.status(401).json({
        error: 'INVALID_REFRESH_TOKEN',
        message: 'Refresh token is invalid or has been tampered with.',
      });
    }

    // ── Check DB: exists and not revoked ──────────────────────────────────────
    const tokenResult = await pool.query(
      `SELECT rt.id, rt.revoked, u.id AS user_id, u.email
       FROM refresh_tokens rt
       JOIN users u ON u.id = rt.user_id
       WHERE rt.token = $1`,
      [refreshToken]
    );

    const row = tokenResult.rows[0];
    if (!row) {
      return res.status(401).json({
        error: 'TOKEN_NOT_FOUND',
        message: 'Refresh token not recognised. Please log in again.',
      });
    }

    if (row.revoked) {
      // Possible token reuse — revoke ALL tokens for this user (security measure)
      await pool.query(
        'UPDATE refresh_tokens SET revoked = TRUE WHERE user_id = $1',
        [row.user_id]
      );
      return res.status(401).json({
        error: 'TOKEN_REUSE_DETECTED',
        message: 'Refresh token has already been used. All sessions have been invalidated. Please log in again.',
      });
    }

    // ── Token rotation: revoke old, issue new pair ────────────────────────────
    await pool.query(
      'UPDATE refresh_tokens SET revoked = TRUE WHERE id = $1',
      [row.id]
    );

    const user = { id: row.user_id, email: row.email };
    const newAccessToken  = signAccessToken(user);
    const newRefreshToken = signRefreshToken(user);

    await pool.query(
      `INSERT INTO refresh_tokens (user_id, token, expires_at)
       VALUES ($1, $2, $3)`,
      [user.id, newRefreshToken, refreshTokenExpiresAt()]
    );

    return res.status(200).json({
      message: 'Token refreshed successfully',
      accessToken:  newAccessToken,
      refreshToken: newRefreshToken,
      tokenType: 'Bearer',
      expiresIn: process.env.ACCESS_TOKEN_EXPIRY || '15m',
    });
  } catch (err) {
    console.error('refreshAccessToken error:', err);
    return res.status(500).json({ error: 'SERVER_ERROR', message: 'Token refresh failed' });
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/auth/logout
// ─────────────────────────────────────────────────────────────────────────────
async function logout(req, res) {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(400).json({
      error: 'MISSING_REFRESH_TOKEN',
      message: 'refreshToken is required to logout',
    });
  }

  try {
    const result = await pool.query(
      'UPDATE refresh_tokens SET revoked = TRUE WHERE token = $1 RETURNING id',
      [refreshToken]
    );

    if (result.rowCount === 0) {
      // Token unknown — treat as already logged out
      return res.status(200).json({ message: 'Logged out successfully' });
    }

    return res.status(200).json({ message: 'Logged out successfully' });
  } catch (err) {
    console.error('logout error:', err);
    return res.status(500).json({ error: 'SERVER_ERROR', message: 'Logout failed' });
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/auth/logout-all  (optional: revoke every session for this user)
// ─────────────────────────────────────────────────────────────────────────────
async function logoutAll(req, res) {
  // req.user set by authenticate middleware
  try {
    await pool.query(
      'UPDATE refresh_tokens SET revoked = TRUE WHERE user_id = $1 AND revoked = FALSE',
      [req.user.id]
    );
    return res.status(200).json({ message: 'All sessions invalidated successfully' });
  } catch (err) {
    console.error('logoutAll error:', err);
    return res.status(500).json({ error: 'SERVER_ERROR', message: 'Logout-all failed' });
  }
}

module.exports = { register, login, getMe, refreshAccessToken, logout, logoutAll };
