const express = require('express');
const router = express.Router();
const {
  getSystemMetrics,
  getDiagnostics,
  exportEncryptedBackup,
  restoreEncryptedBackup,
  runRetentionArchive,
  checkForUpdates,
} = require('../controllers/systemController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect);
router.use(authorize('admin'));

router.get('/metrics', getSystemMetrics);
router.get('/diagnostics', getDiagnostics);
router.get('/updates', checkForUpdates);
router.get('/backup', exportEncryptedBackup);
router.post('/restore', restoreEncryptedBackup);
router.post('/retention', runRetentionArchive);

module.exports = router;
