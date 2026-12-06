const express = require('express');
const router = express.Router();
const {
  getAdmissions,
  createAdmission,
  updateAdmission,
  addAdmissionNote,
  deleteAdmission,
} = require('../controllers/admissionController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validateObjectIdParam } = require('../middleware/securityMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const { validateAdmissionCreate } = require('../validators/clinicalValidator');

router.use(protect);

router
  .route('/')
  .get(getAdmissions)
  .post(authorize('admin', 'doctor', 'nurse'), validateBody(validateAdmissionCreate), createAdmission);

router
  .route('/:id')
  .all(validateObjectIdParam('id'))
  .put(authorize('admin', 'doctor', 'nurse'), updateAdmission)
  .delete(authorize('admin'), deleteAdmission);

router.post('/:id/notes', validateObjectIdParam('id'), authorize('admin', 'doctor', 'nurse'), addAdmissionNote);

module.exports = router;
