const mongoose = require('mongoose');
const { ADMISSION_STATUSES, WARD_TYPES } = require('../config/constants');

const admissionSchema = new mongoose.Schema(
  {
    admissionId: {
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
    bedId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'WardBed',
    },
    branchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
    },
    wardType: {
      type: String,
      enum: WARD_TYPES,
      default: 'General',
    },
    admissionDate: {
      type: Date,
      required: true,
      index: true,
    },
    dischargeDate: {
      type: Date,
    },
    department: {
      type: String,
      required: true,
      index: true,
    },
    doctorName: {
      type: String,
      required: true,
      index: true,
    },
    roomNumber: {
      type: String,
      required: true,
    },
    reason: {
      type: String,
      default: '',
    },
    diagnosis: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ADMISSION_STATUSES,
      default: 'Admitted',
      index: true,
    },
    lengthOfStay: {
      type: Number,
      default: 0,
    },
    nursingNotes: [
      {
        note: { type: String, required: true },
        author: { type: String, default: 'Duty Nurse' },
        vitalsSummary: { type: String, default: '' },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    dailyProgress: [
      {
        summary: { type: String, required: true },
        doctor: { type: String, default: '' },
        date: { type: Date, default: Date.now },
      },
    ],
    dischargePlan: {
      medicationsReady: { type: Boolean, default: false },
      followUpScheduled: { type: Boolean, default: false },
      summaryIssued: { type: Boolean, default: false },
      instructions: { type: String, default: '' },
    },
  },
  {
    timestamps: true,
  }
);

admissionSchema.pre('save', function (next) {
  if (this.admissionDate && this.dischargeDate) {
    const diffTime = Math.abs(new Date(this.dischargeDate) - new Date(this.admissionDate));
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    this.lengthOfStay = diffDays > 0 ? diffDays : 1;
  } else {
    this.lengthOfStay = 0;
  }
  next();
});

admissionSchema.index({ department: 1, status: 1 });
admissionSchema.index({ admissionDate: -1, status: 1 });

module.exports = mongoose.model('Admission', admissionSchema);
