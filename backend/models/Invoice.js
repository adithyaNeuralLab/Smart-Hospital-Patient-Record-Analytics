const mongoose = require('mongoose');
const { INVOICE_STATUSES, PAYMENT_METHODS } = require('../config/constants');

const invoiceItemSchema = new mongoose.Schema(
  {
    description: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['Consultation', 'Room & Bed', 'Laboratory', 'Pharmacy', 'Procedure', 'Other'],
      default: 'Consultation',
    },
    quantity: { type: Number, default: 1, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const invoiceSchema = new mongoose.Schema(
  {
    invoiceId: {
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
    admissionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admission',
    },
    items: {
      type: [invoiceItemSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one billing line item is required',
      },
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    paidAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: INVOICE_STATUSES,
      default: 'Pending',
      index: true,
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      default: 'Cash',
    },
    issuedDate: {
      type: Date,
      default: Date.now,
      index: true,
    },
    dueDate: {
      type: Date,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Automatically compute totalAmount & status before saving
invoiceSchema.pre('validate', function (next) {
  if (Array.isArray(this.items) && this.items.length > 0) {
    this.totalAmount = this.items.reduce(
      (sum, item) => sum + (Number(item.quantity) || 1) * (Number(item.unitPrice) || 0),
      0
    );
  }
  const paid = Number(this.paidAmount) || 0;
  const total = Number(this.totalAmount) || 0;
  if (paid >= total && total > 0) {
    this.status = 'Paid';
  } else if (paid > 0 && paid < total) {
    this.status = 'Partial';
  } else if (this.status === 'Paid' && paid < total) {
    this.status = 'Pending';
  }
  next();
});

invoiceSchema.index({ issuedDate: -1, status: 1 });

module.exports = mongoose.model('Invoice', invoiceSchema);
