const { isValidObjectId } = require('../utils/queryHelper');
const { ADMISSION_STATUSES, LAB_STATUSES } = require('../config/constants');

function validateMedicalRecordCreate(body) {
  const errors = [];
  if (!isValidObjectId(body?.patientId)) errors.push('Valid patientId is required');
  if (!body || typeof body.doctorName !== 'string' || !body.doctorName.trim()) errors.push('Doctor name is required');
  if (!body || typeof body.department !== 'string' || !body.department.trim()) errors.push('Department is required');
  if (!body || typeof body.diagnosis !== 'string' || !body.diagnosis.trim()) errors.push('Diagnosis is required');
  return errors;
}

function validateLabCreate(body) {
  const errors = [];
  if (!isValidObjectId(body?.patientId)) errors.push('Valid patientId is required');
  if (!body || typeof body.testName !== 'string' || !body.testName.trim()) errors.push('Test name is required');
  if (!body || typeof body.category !== 'string' || !body.category.trim()) errors.push('Category is required');
  if (!body || typeof body.result !== 'string' || !body.result.trim()) errors.push('Test result is required');
  if (body?.status && !LAB_STATUSES.includes(body.status)) {
    errors.push(`Status must be one of: ${LAB_STATUSES.join(', ')}`);
  }
  return errors;
}

function validateAdmissionCreate(body) {
  const errors = [];
  if (!isValidObjectId(body?.patientId)) errors.push('Valid patientId is required');
  if (!body || typeof body.department !== 'string' || !body.department.trim()) errors.push('Department is required');
  if (!body || typeof body.doctorName !== 'string' || !body.doctorName.trim()) errors.push('Doctor name is required');
  if (!body || typeof body.roomNumber !== 'string' || !body.roomNumber.trim()) errors.push('Room number is required');
  if (!body || typeof body.diagnosis !== 'string' || !body.diagnosis.trim()) errors.push('Diagnosis is required');
  if (body?.status && !ADMISSION_STATUSES.includes(body.status)) {
    errors.push(`Status must be one of: ${ADMISSION_STATUSES.join(', ')}`);
  }
  return errors;
}

function validatePrescriptionCreate(body) {
  const errors = [];
  if (!isValidObjectId(body?.patientId)) errors.push('Valid patientId is required');
  if (!body || typeof body.doctorName !== 'string' || !body.doctorName.trim()) errors.push('Doctor name is required');
  if (!body || typeof body.medicineName !== 'string' || !body.medicineName.trim()) errors.push('Medicine name is required');
  if (!body || typeof body.dosage !== 'string' || !body.dosage.trim()) errors.push('Dosage is required');
  return errors;
}

module.exports = {
  validateMedicalRecordCreate,
  validateLabCreate,
  validateAdmissionCreate,
  validatePrescriptionCreate,
};
