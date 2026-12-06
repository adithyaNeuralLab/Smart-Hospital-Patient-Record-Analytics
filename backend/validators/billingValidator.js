const { isValidObjectId } = require('../utils/queryHelper');
const { INVOICE_STATUSES, PAYMENT_METHODS } = require('../config/constants');

function validateInvoiceCreate(body) {
  const errors = [];
  if (!isValidObjectId(body?.patientId)) errors.push('Valid patientId is required');
  if (!Array.isArray(body?.items) || body.items.length === 0) {
    errors.push('At least one invoice line item is required');
  } else {
    for (const item of body.items) {
      if (!item || typeof item.description !== 'string' || !item.description.trim()) {
        errors.push('Each invoice item must have a description');
        break;
      }
      if (Number(item.unitPrice) < 0 || !Number.isFinite(Number(item.unitPrice))) {
        errors.push('Each invoice item must have a valid non-negative unitPrice');
        break;
      }
    }
  }
  if (body?.paymentMethod && !PAYMENT_METHODS.includes(body.paymentMethod)) {
    errors.push(`Payment method must be one of: ${PAYMENT_METHODS.join(', ')}`);
  }
  if (body?.status && !INVOICE_STATUSES.includes(body.status)) {
    errors.push(`Status must be one of: ${INVOICE_STATUSES.join(', ')}`);
  }
  return errors;
}

function validateInvoiceUpdate(body) {
  const errors = [];
  if (body?.paidAmount !== undefined && (Number(body.paidAmount) < 0 || !Number.isFinite(Number(body.paidAmount)))) {
    errors.push('Paid amount must be a non-negative number');
  }
  if (body?.paymentMethod !== undefined && !PAYMENT_METHODS.includes(body.paymentMethod)) {
    errors.push(`Payment method must be one of: ${PAYMENT_METHODS.join(', ')}`);
  }
  if (body?.status !== undefined && !INVOICE_STATUSES.includes(body.status)) {
    errors.push(`Status must be one of: ${INVOICE_STATUSES.join(', ')}`);
  }
  return errors;
}

module.exports = {
  validateInvoiceCreate,
  validateInvoiceUpdate,
};
