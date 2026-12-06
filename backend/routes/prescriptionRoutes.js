const express = require('express');
const router = express.Router();
const {
  getPrescriptions,
  createPrescription,
  updatePrescription,
  deletePrescription,
} = require('../controllers/prescriptionController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validateObjectIdParam } = require('../middleware/securityMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const { validatePrescriptionCreate } = require('../validators/clinicalValidator');

router.use(protect);

router
  .route('/')
  .get(getPrescriptions)
  .post(authorize('admin', 'doctor'), validateBody(validatePrescriptionCreate), createPrescription);

router
  .route('/:id')
  .all(validateObjectIdParam('id'))
  .put(authorize('admin', 'doctor'), updatePrescription)
  .delete(authorize('admin'), deletePrescription);

module.exports = router;
