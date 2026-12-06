const { DOCTOR_STATUSES } = require('../config/constants');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateDoctorCreate(body) {
  const errors = [];
  if (!body || typeof body.firstName !== 'string' || !body.firstName.trim()) {
    errors.push('Doctor first name is required');
  }
  if (!body || typeof body.email !== 'string' || !EMAIL_REGEX.test(body.email.trim())) {
    errors.push('Valid doctor email is required');
  }
  if (!body || typeof body.phone !== 'string' || body.phone.trim().length < 7) {
    errors.push('Valid doctor phone number is required');
  }
  if (!body || typeof body.department !== 'string' || !body.department.trim()) {
    errors.push('Department is required');
  }
  if (body?.status && !DOCTOR_STATUSES.includes(body.status)) {
    errors.push(`Status must be one of: ${DOCTOR_STATUSES.join(', ')}`);
  }
  return errors;
}

function validateDoctorUpdate(body) {
  const errors = [];
  if (body?.email !== undefined && !EMAIL_REGEX.test(String(body.email).trim())) {
    errors.push('Valid doctor email is required');
  }
  if (body?.status !== undefined && !DOCTOR_STATUSES.includes(body.status)) {
    errors.push(`Status must be one of: ${DOCTOR_STATUSES.join(', ')}`);
  }
  return errors;
}

module.exports = {
  validateDoctorCreate,
  validateDoctorUpdate,
};
