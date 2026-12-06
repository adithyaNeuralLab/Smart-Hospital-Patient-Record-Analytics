const mongoose = require('mongoose');
const { TRIAGE_LEVELS } = require('../config/constants');

const emergencyCaseSchema = new mongoose.Schema(
  {
    caseId: { type: String, required: true, unique: true, index: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient' },
    patientName: { type: String, required: true, trim: true },
    age: { type: Number, default: 30 },
    gender: { type: String, default: 'Male' },
    contactPhone: { type: String, default: '' },
    emergencyContactPhone: { type: String, default: '' },
    triageLevel: { type: String, enum: TRIAGE_LEVELS, required: true, index: true },
    chiefComplaint: { type: String, required: true },
    vitals: {
      bloodPressure: { type: String, default: '110/70' },
      heartRate: { type: Number, default: 96 },
      temperature: { type: Number, default: 99.1 },
      oxygenSat: { type: Number, default: 94 },
    },
    assignedDoctor: { type: String, default: 'Dr. Deepak Joshi' },
    ambulanceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ambulance' },
    status: { type: String, enum: ['Incoming', 'Triage', 'In Treatment', 'Admitted', 'Stabilized'], default: 'Triage', index: true },
    arrivalTime: { type: Date, default: Date.now, index: true },
    contactNotified: { type: Boolean, default: false },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('EmergencyCase', emergencyCaseSchema);
