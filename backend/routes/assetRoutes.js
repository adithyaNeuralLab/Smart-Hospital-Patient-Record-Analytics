const express = require('express');
const router = express.Router();
const { getAssets, createAsset, logMaintenance } = require('../controllers/assetController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validateObjectIdParam } = require('../middleware/securityMiddleware');

router.use(protect);
router.use(authorize('admin', 'doctor', 'nurse', 'lab_tech'));

router.route('/').get(getAssets).post(authorize('admin'), createAsset);
router.post('/:id/maintenance', validateObjectIdParam('id'), logMaintenance);

module.exports = router;
