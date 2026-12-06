const express = require('express');
const router = express.Router();
const { getBeds, createBed, updateBed } = require('../controllers/inpatientController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validateObjectIdParam } = require('../middleware/securityMiddleware');

router.use(protect);
router.use(authorize('admin', 'doctor', 'nurse'));

router.route('/beds').get(getBeds).post(authorize('admin'), createBed);
router.put('/beds/:id', validateObjectIdParam('id'), updateBed);

module.exports = router;
