const mongoose = require('mongoose');

const dispenseRecordSchema = new mongoose.Schema(
  {
    dispenseId: { type: String, required: true, unique: true, index: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true },
    medicineId: { type: mongoose.Schema.Types.ObjectId, ref: 'Medicine', required: true },
    medicineName: { type: String, required: true },
    prescriptionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Prescription' },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    invoiceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Invoice' },
    dispensedBy: { type: String, default: 'Pharmacist' },
    interactionWarnings: { type: [String], default: [] },
    dispensedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('DispenseRecord', dispenseRecordSchema);
