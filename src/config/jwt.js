const jwt = require('jsonwebtoken');

const ACCESS_TOKEN_SECRET  = process.env.ACCESS_TOKEN_SECRET;
const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET;
const ACCESS_TOKEN_EXPIRY  = process.env.ACCESS_TOKEN_EXPIRY  || '15m';
const REFRESH_TOKEN_EXPIRY = process.env.REFRESH_TOKEN_EXPIRY || '7d';

if (!ACCESS_TOKEN_SECRET || !REFRESH_TOKEN_SECRET) {
  throw new Error('JWT secrets must be set in environment variables');
}

/**
 * Signs a short-lived Access Token containing the user's id and email.
 */
function signAccessToken(payload) {
  return jwt.sign(
    { sub: payload.id, email: payload.email, type: 'access' },
    ACCESS_TOKEN_SECRET,
    { expiresIn: ACCESS_TOKEN_EXPIRY, issuer: 'jwt-auth-system' }
  );
}

/**
 * Signs a long-lived Refresh Token.
 */
function signRefreshToken(payload) {
  return jwt.sign(
    { sub: payload.id, type: 'refresh' },
    REFRESH_TOKEN_SECRET,
    { expiresIn: REFRESH_TOKEN_EXPIRY, issuer: 'jwt-auth-system' }
  );
}

/**
 * Verifies an Access Token and returns its decoded payload.
 * Throws TokenExpiredError or JsonWebTokenError on failure.
 */
function verifyAccessToken(token) {
  const decoded = jwt.verify(token, ACCESS_TOKEN_SECRET, {
    issuer: 'jwt-auth-system',
  });
  if (decoded.type !== 'access') {
    throw new jwt.JsonWebTokenError('Invalid token type');
  }
  return decoded;
}

/**
 * Verifies a Refresh Token and returns its decoded payload.
 */
function verifyRefreshToken(token) {
  const decoded = jwt.verify(token, REFRESH_TOKEN_SECRET, {
    issuer: 'jwt-auth-system',
  });
  if (decoded.type !== 'refresh') {
    throw new jwt.JsonWebTokenError('Invalid token type');
  }
  return decoded;
}

/**
 * Returns the expiry Date for a Refresh Token (for DB storage).
 */
function refreshTokenExpiresAt() {
  const decoded = jwt.decode(signRefreshToken({ id: 'probe' }));
  const ms = (decoded.exp - decoded.iat) * 1000;
  return new Date(Date.now() + ms);
}

module.exports = {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  refreshTokenExpiresAt,
};
