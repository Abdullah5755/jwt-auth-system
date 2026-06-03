require('dotenv').config();

const express   = require('express');
const path      = require('path');
const authRoutes = require('./routes/auth');

const app  = express();
const PORT = parseInt(process.env.PORT || '3000', 10);

// ── Global Middleware ─────────────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Basic security headers (no helmet dependency)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  next();
});

// ── Routes ────────────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);

// Health check
app.get('/health', (_req, res) =>
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
);

// Serve frontend static files
app.use(express.static(path.join(__dirname, '../public')));

// SPA fallback — send index.html for any non-API route
app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// API 404
app.use((_req, res) =>
  res.status(404).json({ error: 'NOT_FOUND', message: 'Route not found' })
);

// Global error handler
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'SERVER_ERROR', message: 'An unexpected error occurred' });
});

// ── Start ─────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀  Auth server running on http://localhost:${PORT}`);
  console.log(`    POST  /api/auth/register`);
  console.log(`    POST  /api/auth/login`);
  console.log(`    GET   /api/auth/me        (protected)`);
  console.log(`    POST  /api/auth/refresh`);
  console.log(`    POST  /api/auth/logout`);
  console.log(`    POST  /api/auth/logout-all (protected)\n`);
});

module.exports = app;
