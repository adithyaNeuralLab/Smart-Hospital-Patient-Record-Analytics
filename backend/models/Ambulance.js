const mongoose = require('mongoose');
const { AMBULANCE_STATUSES } = require('../config/constants');

const ambulanceSchema = new mongoose.Schema(
  {
    vehicleNumber: { type: String, required: true, unique: true, index: true },
    driverName: { type: String, required: true },
    driverPhone: { type: String, required: true },
    paramedicName: { type: String, default: '' },
    type: { type: String, enum: ['ALS (ICU)', 'BLS', 'Cardiac', 'Neonatal'], default: 'ALS (ICU)' },
    status: { type: String, enum: AMBULANCE_STATUSES, default: 'Available', index: true },
    currentLocation: { type: String, default: 'Hospital Bay 1' },
    etaMinutes: { type: Number, default: 0 },
    activeCaseId: { type: mongoose.Schema.Types.ObjectId, ref: 'EmergencyCase', default: null },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Ambulance', ambulanceSchema);
