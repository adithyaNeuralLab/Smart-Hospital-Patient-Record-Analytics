const express = require('express');
const router = express.Router();
const {
  getNotifications,
  createNotification,
  markNotificationRead,
  getFeedback,
  createFeedback,
  resolveFeedback,
  getConsents,
  createConsent,
  toggleConsent,
} = require('../controllers/engagementController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validateObjectIdParam } = require('../middleware/securityMiddleware');

router.use(protect);

// Notifications
router.route('/notifications').get(getNotifications).post(authorize('admin', 'doctor'), createNotification);
router.put('/notifications/:id/read', validateObjectIdParam('id'), markNotificationRead);

// Feedback & Grievances
router.route('/feedback').get(getFeedback).post(createFeedback);
router.put('/feedback/:id/resolve', validateObjectIdParam('id'), authorize('admin', 'doctor'), resolveFeedback);

// Digital Consent Management
router.route('/consents').get(getConsents).post(createConsent);
router.put('/consents/:id', validateObjectIdParam('id'), toggleConsent);

module.exports = router;
