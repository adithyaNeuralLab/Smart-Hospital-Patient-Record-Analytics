const mongoose = require('mongoose');
const { LAB_STATUSES, LAB_WORKFLOW_STATUSES } = require('../config/constants');

const labResultSchema = new mongoose.Schema(
  {
    testId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    barcode: {
      type: String,
      index: true,
      default: '',
    },
    sampleType: {
      type: String,
      default: 'Whole Blood',
    },
    sampleCollectedAt: {
      type: Date,
    },
    workflowStatus: {
      type: String,
      enum: LAB_WORKFLOW_STATUSES,
      default: 'Completed',
      index: true,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
      index: true,
    },
    branchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
    },
    testDate: {
      type: Date,
      default: Date.now,
      index: true,
    },
    testName: {
      type: String,
      required: true,
      index: true,
    },
    category: {
      type: String,
      required: true,
      index: true,
    },
    result: {
      type: String,
      required: true,
    },
    normalRange: {
      type: String,
      default: '',
    },
    unit: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: LAB_STATUSES,
      default: 'Normal',
      index: true,
    },
    doctorName: {
      type: String,
      default: 'Dr. General',
    },
    reportFileName: {
      type: String,
      default: '',
    },
    reportDataUrl: {
      type: String,
      default: '',
    },
    verifiedBy: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

labResultSchema.pre('validate', function (next) {
  if (!this.barcode && this.testId) {
    this.barcode = `SMP-${this.testId.replace(/[^0-9]/g, '') || Date.now().toString().slice(-6)}`;
  }
  next();
});

labResultSchema.index({ status: 1, category: 1 });
labResultSchema.index({ testDate: -1, status: 1 });

module.exports = mongoose.model('LabResult', labResultSchema);
