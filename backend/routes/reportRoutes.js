const express = require('express');
const router = express.Router();
const { getReportMetadata, runCustomReport } = require('../controllers/reportController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect);
router.use(authorize('admin', 'doctor'));

router.get('/metadata', getReportMetadata);
router.post('/query', runCustomReport);

module.exports = router;
