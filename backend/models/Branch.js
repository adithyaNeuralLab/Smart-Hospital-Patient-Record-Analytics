const mongoose = require('mongoose');

const branchSchema = new mongoose.Schema(
  {
    branchCode: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, default: '' },
    address: { type: String, default: '' },
    phone: { type: String, default: '' },
    email: { type: String, default: '' },
    totalBeds: { type: Number, default: 100 },
    icuBeds: { type: Number, default: 20 },
    emergencyHelpline: { type: String, default: '108' },
    isHeadquarters: { type: Boolean, default: false },
    status: { type: String, enum: ['Active', 'Maintenance', 'Inactive'], default: 'Active' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Branch', branchSchema);
