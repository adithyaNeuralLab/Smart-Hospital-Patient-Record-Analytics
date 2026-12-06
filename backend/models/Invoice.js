const mongoose = require('mongoose');
const { INVOICE_STATUSES, PAYMENT_METHODS, CLAIM_STATUSES } = require('../config/constants');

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
    gstApplicable: { type: Boolean, default: false },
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
    branchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
    },
    items: {
      type: [invoiceItemSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one billing line item is required',
      },
    },
    subtotal: { type: Number, default: 0, min: 0 },
    gstRate: { type: Number, default: 0, min: 0, max: 28 },
    gstAmount: { type: Number, default: 0, min: 0 },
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
    refundAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    refundReason: {
      type: String,
      default: '',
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
    paymentGatewayRef: {
      type: String,
      default: '',
    },
    insuranceClaim: {
      provider: { type: String, default: '' },
      policyNumber: { type: String, default: '' },
      cashless: { type: Boolean, default: false },
      claimStatus: { type: String, enum: CLAIM_STATUSES, default: 'None' },
      approvedAmount: { type: Number, default: 0 },
    },
    gstin: {
      type: String,
      default: '29AABCS1429B1ZS',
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

invoiceSchema.pre('validate', function (next) {
  if (Array.isArray(this.items) && this.items.length > 0) {
    this.subtotal = this.items.reduce(
      (sum, item) => sum + (Number(item.quantity) || 1) * (Number(item.unitPrice) || 0),
      0
    );
    const taxable = this.items.reduce(
      (sum, item) =>
        sum + (item.gstApplicable || item.category === 'Pharmacy' ? (Number(item.quantity) || 1) * (Number(item.unitPrice) || 0) : 0),
      0
    );
    const rate = Number(this.gstRate) || 0;
    this.gstAmount = Math.round((taxable * rate) / 100);
    this.totalAmount = this.subtotal + this.gstAmount;
  }

  const paid = Number(this.paidAmount) || 0;
  const total = Number(this.totalAmount) || 0;
  const refunded = Number(this.refundAmount) || 0;

  if (refunded > 0 && refunded >= paid) {
    this.status = 'Refunded';
  } else if (paid >= total && total > 0) {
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
