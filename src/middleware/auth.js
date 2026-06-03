const jwt = require('jsonwebtoken');
const { verifyAccessToken } = require('../config/jwt');

/**
 * authenticate
 * ─────────────
 * Extracts the Bearer token from the Authorization header, verifies it,
 * and attaches the decoded payload to `req.user`.
 *
 * On failure it returns a descriptive error so the client knows whether
 * to refresh (token expired) or re-login (token invalid).
 */
function authenticate(req, res, next) {
  const authHeader = req.headers['authorization'];

  if (!authHeader) {
    return res.status(401).json({
      error: 'MISSING_TOKEN',
      message: 'Authorization header is required (Bearer <token>)',
    });
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') {
    return res.status(401).json({
      error: 'MALFORMED_TOKEN',
      message: 'Authorization header must follow the format: Bearer <token>',
    });
  }

  const token = parts[1];

  try {
    const decoded = verifyAccessToken(token);
    // Attach only what downstream handlers need
    req.user = { id: decoded.sub, email: decoded.email };
    return next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      return res.status(401).json({
        error: 'TOKEN_EXPIRED',
        message: 'Access token has expired. Please refresh it.',
        hint:  'POST /api/auth/refresh  with your refresh token',
        expiredAt: err.expiredAt,
      });
    }

    // JsonWebTokenError, NotBeforeError, or anything else
    return res.status(401).json({
      error: 'INVALID_TOKEN',
      message: 'Access token is invalid or has been tampered with.',
    });
  }
}

module.exports = { authenticate };
