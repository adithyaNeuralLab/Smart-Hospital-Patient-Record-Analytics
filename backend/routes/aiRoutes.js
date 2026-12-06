const express = require('express');
const router = express.Router();
const { analyzeClinicalCase, analyzeMedicalImage, patientChatbot } = require('../controllers/aiController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect);

router.post('/cdss/analyze', authorize('admin', 'doctor', 'nurse'), analyzeClinicalCase);
router.post('/imaging/analyze', authorize('admin', 'doctor'), analyzeMedicalImage);
router.post('/chatbot', patientChatbot);

module.exports = router;
