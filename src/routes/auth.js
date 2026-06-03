const express    = require('express');
const router     = express.Router();
const { authenticate } = require('../middleware/auth');
const {
  register,
  login,
  getMe,
  refreshAccessToken,
  logout,
  logoutAll,
} = require('../controllers/authController');

// Public routes
router.post('/register', register);
router.post('/login',    login);
router.post('/refresh',  refreshAccessToken);
router.post('/logout',   logout);

// Protected routes  (require valid access token)
router.get('/me',          authenticate, getMe);
router.post('/logout-all', authenticate, logoutAll);

module.exports = router;
