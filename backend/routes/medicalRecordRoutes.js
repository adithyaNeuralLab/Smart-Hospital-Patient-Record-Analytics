const express = require('express');
const router = express.Router();
const {
  getMedicalRecords,
  getMedicalRecordById,
  createMedicalRecord,
  updateMedicalRecord,
  deleteMedicalRecord,
} = require('../controllers/medicalRecordController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validateObjectIdParam } = require('../middleware/securityMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const { validateMedicalRecordCreate } = require('../validators/clinicalValidator');

router.use(protect);

router
  .route('/')
  .get(getMedicalRecords)
  .post(authorize('admin', 'doctor'), validateBody(validateMedicalRecordCreate), createMedicalRecord);

router
  .route('/:id')
  .all(validateObjectIdParam('id'))
  .get(getMedicalRecordById)
  .put(authorize('admin', 'doctor'), updateMedicalRecord)
  .delete(authorize('admin'), deleteMedicalRecord);

module.exports = router;
