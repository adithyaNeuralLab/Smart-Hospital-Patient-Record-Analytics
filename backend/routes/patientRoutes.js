const express = require('express');
const router = express.Router();
const {
  getPatients,
  getPatientById,
  createPatient,
  updatePatient,
  deletePatient,
} = require('../controllers/patientController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validateObjectIdParam } = require('../middleware/securityMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const { validatePatientCreate, validatePatientUpdate } = require('../validators/patientValidator');

router.use(protect);

router
  .route('/')
  .get(getPatients)
  .post(authorize('admin', 'doctor'), validateBody(validatePatientCreate), createPatient);

router
  .route('/:id')
  .all(validateObjectIdParam('id'))
  .get(getPatientById)
  .put(authorize('admin', 'doctor'), validateBody(validatePatientUpdate), updatePatient)
  .delete(authorize('admin'), deletePatient);

module.exports = router;
