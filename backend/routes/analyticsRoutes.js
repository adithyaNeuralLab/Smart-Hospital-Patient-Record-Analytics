const express = require('express');
const router = express.Router();
const {
  getOverview,
  getDemographics,
  getDiseaseAnalytics,
  getAdmissionAnalytics,
  getLabAnalytics,
  getTrends,
  getDepartmentAnalytics,
  getPredictiveAnalytics,
} = require('../controllers/analyticsController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect);
router.use(authorize('admin', 'doctor', 'nurse', 'pharmacist', 'lab_tech'));

router.get('/overview', getOverview);
router.get('/demographics', getDemographics);
router.get('/diseases', getDiseaseAnalytics);
router.get('/admissions', getAdmissionAnalytics);
router.get('/labs', getLabAnalytics);
router.get('/trends', getTrends);
router.get('/departments', getDepartmentAnalytics);
router.get('/predictive', getPredictiveAnalytics);

module.exports = router;
