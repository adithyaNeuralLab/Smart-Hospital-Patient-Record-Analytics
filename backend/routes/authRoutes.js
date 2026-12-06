const express = require('express');
const router = express.Router();
const {
  loginUser,
  registerUser,
  refreshAccessToken,
  setupTwoFactor,
  verifyAndToggleTwoFactor,
  requestEmailOtp,
  verifyEmailOtp,
  getSessions,
  revokeSession,
  createStaffUser,
  getStaffUsers,
  getMe,
  updatePreferences,
  changePassword,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { authLimiter } = require('../middleware/rateLimitMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const { validateObjectIdParam } = require('../middleware/securityMiddleware');
const {
  validateLogin,
  validateRegister,
  validateChangePassword,
} = require('../validators/authValidator');

router.post('/login', authLimiter, validateBody(validateLogin), loginUser);
router.post('/register', authLimiter, validateBody(validateRegister), registerUser);
router.post('/refresh', authLimiter, refreshAccessToken);
router.get('/me', protect, getMe);
router.put('/preferences', protect, updatePreferences);
router.put('/password', protect, validateBody(validateChangePassword), changePassword);
router.post('/2fa/setup', protect, setupTwoFactor);
router.post('/2fa/verify', protect, verifyAndToggleTwoFactor);
router.post('/otp/request', protect, requestEmailOtp);
router.post('/otp/verify', protect, verifyEmailOtp);
router.get('/sessions', protect, getSessions);
router.delete('/sessions/:id', protect, validateObjectIdParam('id'), revokeSession);
router
  .route('/staff')
  .get(protect, authorize('admin'), getStaffUsers)
  .post(protect, authorize('admin'), validateBody(validateRegister), createStaffUser);

module.exports = router;
