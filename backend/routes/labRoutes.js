const express = require('express');
const router = express.Router();
const {
  getLabResults,
  createLabResult,
  updateLabResult,
  deleteLabResult,
} = require('../controllers/labController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validateObjectIdParam } = require('../middleware/securityMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const { validateLabCreate } = require('../validators/clinicalValidator');

router.use(protect);

router
  .route('/')
  .get(getLabResults)
  .post(authorize('admin', 'doctor', 'lab_tech'), validateBody(validateLabCreate), createLabResult);

router
  .route('/:id')
  .all(validateObjectIdParam('id'))
  .put(authorize('admin', 'doctor', 'lab_tech'), updateLabResult)
  .delete(authorize('admin'), deleteLabResult);

module.exports = router;
