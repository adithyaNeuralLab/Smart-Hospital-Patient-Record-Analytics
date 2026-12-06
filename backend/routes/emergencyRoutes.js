const express = require('express');
const router = express.Router();
const {
  getEmergencyCases,
  createEmergencyCase,
  updateEmergencyCase,
  getAmbulances,
  createAmbulance,
  updateAmbulance,
} = require('../controllers/emergencyController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validateObjectIdParam } = require('../middleware/securityMiddleware');

router.use(protect);
router.use(authorize('admin', 'doctor', 'nurse'));

router.route('/cases').get(getEmergencyCases).post(createEmergencyCase);
router.put('/cases/:id', validateObjectIdParam('id'), updateEmergencyCase);

router.route('/ambulances').get(getAmbulances).post(authorize('admin'), createAmbulance);
router.put('/ambulances/:id', validateObjectIdParam('id'), updateAmbulance);

module.exports = router;
