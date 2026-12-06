const express = require('express');
const router = express.Router();
const {
  loginUser,
  registerUser,
  createStaffUser,
  getStaffUsers,
  getMe,
  changePassword,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { authLimiter } = require('../middleware/rateLimitMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const {
  validateLogin,
  validateRegister,
  validateChangePassword,
} = require('../validators/authValidator');

router.post('/login', authLimiter, validateBody(validateLogin), loginUser);
router.post('/register', authLimiter, validateBody(validateRegister), registerUser);
router.get('/me', protect, getMe);
router.put('/password', protect, validateBody(validateChangePassword), changePassword);
router
  .route('/staff')
  .get(protect, authorize('admin'), getStaffUsers)
  .post(protect, authorize('admin'), validateBody(validateRegister), createStaffUser);

module.exports = router;
