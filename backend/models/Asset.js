const mongoose = require('mongoose');
const { ASSET_CATEGORIES, ASSET_STATUSES } = require('../config/constants');

const assetSchema = new mongoose.Schema(
  {
    assetCode: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, enum: ASSET_CATEGORIES, required: true, index: true },
    department: { type: String, default: 'General Medicine' },
    serialNumber: { type: String, default: '' },
    vendorName: { type: String, default: '' },
    vendorContact: { type: String, default: '' },
    quantity: { type: Number, default: 1, min: 0 },
    minThreshold: { type: Number, default: 1, min: 0 },
    procurementCost: { type: Number, default: 0, min: 0 },
    purchaseDate: { type: Date, default: Date.now },
    nextMaintenanceDate: { type: Date },
    status: { type: String, enum: ASSET_STATUSES, default: 'Operational', index: true },
    maintenanceLogs: [
      {
        date: { type: Date, default: Date.now },
        notes: { type: String, required: true },
        cost: { type: Number, default: 0 },
        technician: { type: String, default: '' },
      },
    ],
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Asset', assetSchema);
