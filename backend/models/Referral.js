const mongoose = require('mongoose');

const referralSchema = new mongoose.Schema(
  {
    referralId: { type: String, required: true, unique: true, index: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
    fromBranchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch' },
    toBranchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch' },
    toHospitalName: { type: String, required: true },
    department: { type: String, required: true },
    reason: { type: String, required: true },
    referredBy: { type: String, required: true },
    status: { type: String, enum: ['Pending', 'Accepted', 'Completed', 'Declined'], default: 'Pending' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Referral', referralSchema);
