const express = require('express');
const router = express.Router();
const {
  getMedicines,
  createMedicine,
  updateMedicine,
  getSuppliers,
  createSupplier,
  getPurchaseOrders,
  createPurchaseOrder,
  receivePurchaseOrder,
  dispenseMedicine,
  getDispenseHistory,
} = require('../controllers/pharmacyController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validateObjectIdParam } = require('../middleware/securityMiddleware');

router.use(protect);
router.use(authorize('admin', 'doctor', 'pharmacist', 'nurse'));

router.route('/medicines').get(getMedicines).post(authorize('admin', 'pharmacist'), createMedicine);
router.put('/medicines/:id', validateObjectIdParam('id'), authorize('admin', 'pharmacist'), updateMedicine);

router.route('/suppliers').get(getSuppliers).post(authorize('admin', 'pharmacist'), createSupplier);

router.route('/purchase-orders').get(getPurchaseOrders).post(authorize('admin', 'pharmacist'), createPurchaseOrder);
router.post('/purchase-orders/:id/receive', validateObjectIdParam('id'), authorize('admin', 'pharmacist'), receivePurchaseOrder);

router.post('/dispense', authorize('admin', 'doctor', 'pharmacist'), dispenseMedicine);
router.get('/dispense-history', getDispenseHistory);

module.exports = router;
