const express = require('express');
const router = express.Router();
const {
  getStaffRecords,
  createStaffRecord,
  updateStaffRecord,
  clockAttendance,
  requestLeave,
  reviewLeave,
} = require('../controllers/staffController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validateObjectIdParam } = require('../middleware/securityMiddleware');

router.use(protect);
router.use(authorize('admin', 'doctor', 'nurse', 'pharmacist', 'lab_tech'));

router.route('/').get(getStaffRecords).post(authorize('admin'), createStaffRecord);
router.put('/:id', validateObjectIdParam('id'), authorize('admin'), updateStaffRecord);
router.post('/:id/attendance', validateObjectIdParam('id'), clockAttendance);
router.post('/:id/leave', validateObjectIdParam('id'), requestLeave);
router.put('/:id/leave/:leaveId', validateObjectIdParam('id'), authorize('admin'), reviewLeave);

module.exports = router;
