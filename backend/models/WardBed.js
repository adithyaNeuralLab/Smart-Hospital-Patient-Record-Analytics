const mongoose = require('mongoose');
const { WARD_TYPES, BED_STATUSES } = require('../config/constants');

const wardBedSchema = new mongoose.Schema(
  {
    bedNumber: { type: String, required: true, unique: true, index: true },
    wardName: { type: String, required: true, trim: true },
    wardType: { type: String, enum: WARD_TYPES, default: 'General', index: true },
    department: { type: String, default: 'General Medicine' },
    floor: { type: String, default: '1st Floor' },
    dailyRate: { type: Number, default: 1500, min: 0 },
    hasVentilator: { type: Boolean, default: false },
    hasCardiacMonitor: { type: Boolean, default: false },
    status: { type: String, enum: BED_STATUSES, default: 'Available', index: true },
    currentPatientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', default: null },
    currentAdmissionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Admission', default: null },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('WardBed', wardBedSchema);
