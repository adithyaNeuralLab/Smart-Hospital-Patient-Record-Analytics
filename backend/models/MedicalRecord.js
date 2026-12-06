const mongoose = require('mongoose');

const medicalRecordSchema = new mongoose.Schema(
  {
    recordId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
      index: true,
    },
    visitDate: {
      type: Date,
      default: Date.now,
      index: true,
    },
    doctorName: {
      type: String,
      required: true,
      index: true,
    },
    department: {
      type: String,
      required: true,
      index: true,
    },
    symptoms: {
      type: [String],
      default: [],
    },
    diagnosis: {
      type: String,
      required: true,
      index: true,
    },
    treatment: {
      type: String,
      default: '',
    },
    prescription: {
      type: String,
      default: '',
    },
    labTests: {
      type: [String],
      default: [],
    },
    vitalSigns: {
      bloodPressure: { type: String, default: '120/80' },
      heartRate: { type: Number, default: 72 },
      temperature: { type: Number, default: 98.6 },
      oxygenSat: { type: Number, default: 98 },
    },
    admissionStatus: {
      type: String,
      enum: ['Outpatient', 'Admitted', 'Discharged'],
      default: 'Outpatient',
    },
    dischargeDate: {
      type: Date,
    },
    followUpDate: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for analytics queries
medicalRecordSchema.index({ department: 1, diagnosis: 1 });
medicalRecordSchema.index({ visitDate: -1, department: 1 });

module.exports = mongoose.model('MedicalRecord', medicalRecordSchema);
