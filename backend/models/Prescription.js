const mongoose = require('mongoose');

const prescriptionSchema = new mongoose.Schema(
  {
    prescriptionId: {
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
    doctorName: {
      type: String,
      required: true,
      index: true,
    },
    medicineName: {
      type: String,
      required: true,
      index: true,
    },
    dosage: {
      type: String,
      required: true,
    },
    frequency: {
      type: String,
      default: 'Once daily',
    },
    duration: {
      type: String,
      default: '7 days',
    },
    prescribedDate: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

prescriptionSchema.index({ medicineName: 1, prescribedDate: -1 });

module.exports = mongoose.model('Prescription', prescriptionSchema);
