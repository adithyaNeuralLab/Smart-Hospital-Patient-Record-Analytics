const express = require('express');
const router = express.Router();
const { getBranches, createBranch, getReferrals, createReferral } = require('../controllers/branchController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect);

router.route('/branches').get(getBranches).post(authorize('admin'), createBranch);
router.route('/referrals').get(authorize('admin', 'doctor'), getReferrals).post(authorize('admin', 'doctor'), createReferral);

module.exports = router;
