const mongoose = require('mongoose');

const medicineSchema = new mongoose.Schema(
  {
    medicineCode: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true, index: true },
    genericName: { type: String, default: '', trim: true },
    category: { type: String, default: 'Tablet' },
    batchNumber: { type: String, required: true, trim: true },
    expiryDate: { type: Date, required: true, index: true },
    stockQuantity: { type: Number, required: true, min: 0, default: 0 },
    reorderLevel: { type: Number, default: 25, min: 0 },
    unitPrice: { type: Number, required: true, min: 0 },
    manufacturer: { type: String, default: '' },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier' },
    interactions: { type: [String], default: [] },
    allergyTags: { type: [String], default: [] },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Medicine', medicineSchema);
