const express = require('express');
const router = express.Router();
const {
  getAppointments,
  getDoctorAvailability,
  createAppointment,
  updateAppointment,
  deleteAppointment,
} = require('../controllers/appointmentController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validateObjectIdParam } = require('../middleware/securityMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const { validateAppointmentCreate, validateAppointmentUpdate } = require('../validators/appointmentValidator');

router.use(protect);

router.get('/availability', getDoctorAvailability);

router
  .route('/')
  .get(getAppointments)
  .post(validateBody(validateAppointmentCreate), createAppointment);

router
  .route('/:id')
  .all(validateObjectIdParam('id'))
  .put(validateBody(validateAppointmentUpdate), updateAppointment)
  .delete(authorize('admin'), deleteAppointment);

module.exports = router;
