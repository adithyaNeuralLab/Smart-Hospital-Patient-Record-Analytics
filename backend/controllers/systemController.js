const mongoose = require('mongoose');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const MedicalRecord = require('../models/MedicalRecord');
const LabResult = require('../models/LabResult');
const Admission = require('../models/Admission');
const Prescription = require('../models/Prescription');
const Appointment = require('../models/Appointment');
const Invoice = require('../models/Invoice');
const AuditLog = require('../models/AuditLog');
const { encryptBackupPayload, decryptBackupPayload } = require('../utils/cryptoHelper');
const metricsTracker = require('../utils/metricsTracker');
const cacheManager = require('../utils/cacheManager');
const { getJobHistory, runMaintenanceSweep } = require('../jobs/scheduler');

// @desc    System Metrics, Cache Stats & Audit Trail
// @route   GET /api/system/metrics
// @access  Private (Admin / Super Admin)
const getSystemMetrics = async (req, res) => {
  try {
    const auditLogs = await AuditLog.find().sort({ createdAt: -1 }).limit(30);
    return res.json({
      metrics: metricsTracker.getSnapshot(),
      cache: cacheManager.getStats(),
      backgroundJobs: getJobHistory(),
      auditLogs,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Database Connection Diagnostic Utility
// @route   GET /api/system/diagnostics
// @access  Private (Admin / Super Admin)
const getDiagnostics = async (req, res) => {
  try {
    const start = Date.now();
    await mongoose.connection.db.admin().ping();
    const pingMs = Date.now() - start;
    const redisOk = await cacheManager.pingRedis();

    return res.json({
      mongoConnected: mongoose.connection.readyState === 1,
      mongoHost: mongoose.connection.host,
      mongoDb: mongoose.connection.name,
      mongoPingMs: pingMs,
      cacheStats: cacheManager.getStats(),
      redisPingOk: redisOk,
      nodeVersion: process.version,
      platform: process.platform,
    });
  } catch (error) {
    return res.status(503).json({
      mongoConnected: false,
      error: error.message,
    });
  }
};

// @desc    Export AES-256-GCM Encrypted Database Backup
// @route   GET /api/system/backup
// @access  Private (Admin / Super Admin)
const exportEncryptedBackup = async (req, res) => {
  try {
    const [patients, doctors, medicalRecords, labResults, admissions, prescriptions, appointments, invoices] =
      await Promise.all([
        Patient.find().lean(),
        Doctor.find().lean(),
        MedicalRecord.find().lean(),
        LabResult.find().lean(),
        Admission.find().lean(),
        Prescription.find().lean(),
        Appointment.find().lean(),
        Invoice.find().lean(),
      ]);

    const snapshot = {
      version: '3.0.0',
      exportedAt: new Date().toISOString(),
      collections: { patients, doctors, medicalRecords, labResults, admissions, prescriptions, appointments, invoices },
    };

    const encrypted = encryptBackupPayload(snapshot);

    return res.json({
      format: 'AES-256-GCM',
      exportedAt: snapshot.exportedAt,
      counts: {
        patients: patients.length,
        doctors: doctors.length,
        medicalRecords: medicalRecords.length,
        labResults: labResults.length,
        admissions: admissions.length,
        prescriptions: prescriptions.length,
        appointments: appointments.length,
        invoices: invoices.length,
      },
      encryptedPayload: encrypted,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Verify & Restore from Encrypted Backup (or dry-run validate)
// @route   POST /api/system/restore
// @access  Private (Admin / Super Admin)
const restoreEncryptedBackup = async (req, res) => {
  try {
    const { encryptedPayload, dryRun = true } = req.body;
    if (!encryptedPayload || typeof encryptedPayload !== 'string') {
      return res.status(400).json({ message: 'encryptedPayload is required' });
    }

    const snapshot = decryptBackupPayload(encryptedPayload);
    if (!snapshot || !snapshot.collections) {
      return res.status(400).json({ message: 'Invalid backup payload structure' });
    }

    const summary = Object.fromEntries(
      Object.entries(snapshot.collections).map(([k, v]) => [k, Array.isArray(v) ? v.length : 0])
    );

    if (dryRun) {
      return res.json({ verified: true, dryRun: true, exportedAt: snapshot.exportedAt, summary });
    }

    // Restore idempotently using bulkWrite upserts
    const modelMap = {
      patients: Patient,
      doctors: Doctor,
      medicalRecords: MedicalRecord,
      labResults: LabResult,
      admissions: Admission,
      prescriptions: Prescription,
      appointments: Appointment,
      invoices: Invoice,
    };

    for (const [key, Model] of Object.entries(modelMap)) {
      const docs = snapshot.collections[key];
      if (Array.isArray(docs) && docs.length > 0) {
        await Model.bulkWrite(
          docs.map((d) => ({
            updateOne: { filter: { _id: d._id }, update: { $set: d }, upsert: true },
          }))
        );
      }
    }

    cacheManager.clear();
    return res.json({ restored: true, summary });
  } catch (error) {
    return res.status(400).json({ message: `Backup decryption/restore failed: ${error.message}` });
  }
};

// @desc    Archive old inactive records per retention policy
// @route   POST /api/system/retention
// @access  Private (Admin / Super Admin)
const runRetentionArchive = async (req, res) => {
  try {
    const retentionDays = Math.max(30, Number(req.body.retentionDays) || 730);
    const cutoff = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000);
    const result = await Patient.updateMany(
      { registrationDate: mongoose.trusted({ $lt: cutoff }), archived: mongoose.trusted({ $ne: true }) },
      { $set: { archived: true } }
    );
    const sweep = await runMaintenanceSweep();
    return res.json({
      retentionDays,
      cutoffDate: cutoff.toISOString(),
      archivedCount: result.modifiedCount || 0,
      maintenanceSweep: sweep,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Check GitHub Releases for newer application updates
// @route   GET /api/system/updates
// @access  Private (Admin / Super Admin)
const checkForUpdates = async (req, res) => {
  const currentVersion = '3.0.0';
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const resp = await fetch(
      'https://api.github.com/repos/adithyaNeuralLab/Smart-Hospital-Patient-Record-Analytics/releases/latest',
      { headers: { 'User-Agent': 'SmartHospital-HIMS-Updater/3.0' }, signal: controller.signal }
    );
    clearTimeout(timer);
    if (!resp.ok) {
      return res.json({
        currentVersion,
        latestVersion: currentVersion,
        updateAvailable: false,
        status: 'offline-or-no-release',
      });
    }
    const release = await resp.json();
    const latestTag = String(release.tag_name || 'v3.0.0').replace(/^v/, '');
    const updateAvailable = latestTag !== currentVersion;
    return res.json({
      currentVersion,
      latestVersion: latestTag,
      updateAvailable,
      releaseUrl: release.html_url || 'https://github.com/adithyaNeuralLab/Smart-Hospital-Patient-Record-Analytics/releases',
      publishedAt: release.published_at || null,
    });
  } catch {
    return res.json({
      currentVersion,
      latestVersion: currentVersion,
      updateAvailable: false,
      status: 'unreachable',
    });
  }
};

module.exports = {
  getSystemMetrics,
  getDiagnostics,
  exportEncryptedBackup,
  restoreEncryptedBackup,
  runRetentionArchive,
  checkForUpdates,
};
