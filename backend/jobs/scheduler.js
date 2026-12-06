const mongoose = require('mongoose');
const Medicine = require('../models/Medicine');
const Appointment = require('../models/Appointment');
const Notification = require('../models/Notification');
const { emitRealtimeEvent } = require('../realtime/socketServer');
const logger = require('../utils/logger');

const jobHistory = [];

async function runMaintenanceSweep() {
  const started = new Date();
  let alertsGenerated = 0;

  try {
    const lowStockMeds = await Medicine.aggregate([
      { $match: { $expr: { $lte: ['$stockQuantity', '$reorderLevel'] } } },
      { $limit: 10 },
    ]);

    const thirtyDaysFromNow = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const expiringMeds = await Medicine.find({
      expiryDate: mongoose.trusted({ $lte: thirtyDaysFromNow }),
    }).limit(10);

    if (lowStockMeds.length > 0 || expiringMeds.length > 0) {
      alertsGenerated++;
      const msg = `${lowStockMeds.length} low-stock medicine(s) and ${expiringMeds.length} expiring batch(es) detected.`;
      await Notification.create({
        title: 'Pharmacy Inventory Alert',
        message: msg,
        type: 'Prescription',
        channel: 'In-App',
        targetRole: 'pharmacist',
        priority: 'High',
      });
      emitRealtimeEvent('notification:new', { title: 'Pharmacy Inventory Alert', message: msg });
    }

    const upcomingAppointments = await Appointment.countDocuments({
      status: mongoose.trusted({ $in: ['Scheduled', 'Confirmed'] }),
      appointmentDate: mongoose.trusted({ $gte: new Date() }),
    });

    const record = {
      job: 'maintenance_sweep',
      ranAt: started.toISOString(),
      alertsGenerated,
      upcomingAppointments,
      status: 'completed',
    };
    jobHistory.unshift(record);
    if (jobHistory.length > 20) jobHistory.length = 20;
    return record;
  } catch (err) {
    logger.warn('Background job sweep error', err?.message);
    return { job: 'maintenance_sweep', ranAt: started.toISOString(), status: 'failed', error: err?.message };
  }
}

let intervalRef = null;

function startBackgroundJobs() {
  if (process.env.NODE_ENV === 'test' || intervalRef) return;
  // Run every 15 minutes in active server mode
  intervalRef = setInterval(runMaintenanceSweep, 15 * 60 * 1000);
  if (intervalRef.unref) intervalRef.unref();
}

function getJobHistory() {
  return jobHistory;
}

module.exports = { startBackgroundJobs, runMaintenanceSweep, getJobHistory };
