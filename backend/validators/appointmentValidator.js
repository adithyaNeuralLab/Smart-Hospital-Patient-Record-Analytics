const { isValidObjectId } = require('../utils/queryHelper');
const { APPOINTMENT_TYPES, APPOINTMENT_STATUSES } = require('../config/constants');

function validateAppointmentCreate(body) {
  const errors = [];
  if (!isValidObjectId(body?.patientId)) errors.push('Valid patientId is required');
  if (!body || typeof body.doctorName !== 'string' || !body.doctorName.trim()) errors.push('Doctor name is required');
  if (!body || typeof body.department !== 'string' || !body.department.trim()) errors.push('Department is required');
  if (!body || !body.appointmentDate || isNaN(new Date(body.appointmentDate).getTime())) {
    errors.push('Valid appointment date is required');
  }
  if (body?.type && !APPOINTMENT_TYPES.includes(body.type)) {
    errors.push(`Type must be one of: ${APPOINTMENT_TYPES.join(', ')}`);
  }
  if (body?.status && !APPOINTMENT_STATUSES.includes(body.status)) {
    errors.push(`Status must be one of: ${APPOINTMENT_STATUSES.join(', ')}`);
  }
  return errors;
}

function validateAppointmentUpdate(body) {
  const errors = [];
  if (body?.type !== undefined && !APPOINTMENT_TYPES.includes(body.type)) {
    errors.push(`Type must be one of: ${APPOINTMENT_TYPES.join(', ')}`);
  }
  if (body?.status !== undefined && !APPOINTMENT_STATUSES.includes(body.status)) {
    errors.push(`Status must be one of: ${APPOINTMENT_STATUSES.join(', ')}`);
  }
  if (body?.appointmentDate !== undefined && isNaN(new Date(body.appointmentDate).getTime())) {
    errors.push('Valid appointment date is required');
  }
  return errors;
}

module.exports = {
  validateAppointmentCreate,
  validateAppointmentUpdate,
};
