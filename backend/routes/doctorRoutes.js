const express = require('express');
const router = express.Router();
const {
  getDoctors,
  getDoctorById,
  createDoctor,
  updateDoctor,
  deleteDoctor,
} = require('../controllers/doctorController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validateObjectIdParam } = require('../middleware/securityMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const { validateDoctorCreate, validateDoctorUpdate } = require('../validators/doctorValidator');

router.use(protect);

router
  .route('/')
  .get(getDoctors)
  .post(authorize('admin', 'doctor'), validateBody(validateDoctorCreate), createDoctor);

router
  .route('/:id')
  .all(validateObjectIdParam('id'))
  .get(getDoctorById)
  .put(authorize('admin', 'doctor'), validateBody(validateDoctorUpdate), updateDoctor)
  .delete(authorize('admin'), deleteDoctor);

module.exports = router;
