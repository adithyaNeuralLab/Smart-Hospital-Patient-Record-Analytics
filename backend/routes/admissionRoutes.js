const express = require('express');
const router = express.Router();
const {
  getAdmissions,
  createAdmission,
  updateAdmission,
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
  .post(authorize('admin', 'doctor'), validateBody(validateAdmissionCreate), createAdmission);

router
  .route('/:id')
  .all(validateObjectIdParam('id'))
  .put(authorize('admin', 'doctor'), updateAdmission)
  .delete(authorize('admin'), deleteAdmission);

module.exports = router;
