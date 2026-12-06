const express = require('express');
const router = express.Router();
const {
  getEhrDocuments,
  createEhrDocument,
  shareEhrDocument,
  accessSharedEhr,
  deleteEhrDocument,
} = require('../controllers/ehrController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validateObjectIdParam } = require('../middleware/securityMiddleware');

// Public tokenized inter-hospital exchange endpoint
router.get('/shared/:token', accessSharedEhr);

router.use(protect);

router
  .route('/')
  .get(getEhrDocuments)
  .post(authorize('admin', 'doctor', 'nurse', 'lab_tech'), createEhrDocument);

router.post('/:id/share', validateObjectIdParam('id'), shareEhrDocument);
router.delete('/:id', validateObjectIdParam('id'), authorize('admin'), deleteEhrDocument);

module.exports = router;
