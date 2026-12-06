const mongoose = require('mongoose');

const labResultSchema = new mongoose.Schema(
  {
    testId: {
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
      enum: ['Normal', 'Abnormal', 'Critical', 'Pending'],
      default: 'Normal',
      index: true,
    },
    doctorName: {
      type: String,
      default: 'Dr. General',
    },
  },
  {
    timestamps: true,
  }
);

labResultSchema.index({ status: 1, category: 1 });
labResultSchema.index({ testDate: -1, status: 1 });

module.exports = mongoose.model('LabResult', labResultSchema);
