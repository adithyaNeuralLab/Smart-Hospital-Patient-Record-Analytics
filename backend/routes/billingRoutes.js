const express = require('express');
const router = express.Router();
const {
  getInvoices,
  createInvoice,
  updateInvoice,
  deleteInvoice,
} = require('../controllers/billingController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validateObjectIdParam } = require('../middleware/securityMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const { validateInvoiceCreate, validateInvoiceUpdate } = require('../validators/billingValidator');

router.use(protect);

router
  .route('/')
  .get(getInvoices)
  .post(authorize('admin', 'doctor'), validateBody(validateInvoiceCreate), createInvoice);

router
  .route('/:id')
  .all(validateObjectIdParam('id'))
  .put(authorize('admin', 'doctor'), validateBody(validateInvoiceUpdate), updateInvoice)
  .delete(authorize('admin'), deleteInvoice);

module.exports = router;
