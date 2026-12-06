const { BLOOD_GROUPS, GENDERS, INSURANCE_TYPES } = require('../config/constants');

function validatePatientCreate(body) {
  const errors = [];
  if (!body || typeof body.firstName !== 'string' || body.firstName.trim().length < 1) {
    errors.push('First name is required');
  }
  const age = Number(body?.age);
  if (!Number.isFinite(age) || age < 0 || age > 130) {
    errors.push('Age must be a number between 0 and 130');
  }
  if (!GENDERS.includes(body?.gender)) {
    errors.push(`Gender must be one of: ${GENDERS.join(', ')}`);
  }
  if (!BLOOD_GROUPS.includes(body?.bloodGroup)) {
    errors.push(`Blood group must be one of: ${BLOOD_GROUPS.join(', ')}`);
  }
  if (!body || typeof body.phone !== 'string' || body.phone.trim().length < 7) {
    errors.push('Valid phone number (at least 7 digits) is required');
  }
  if (!body || typeof body.city !== 'string' || body.city.trim().length < 1) {
    errors.push('City is required');
  }
  if (body?.insuranceType && !INSURANCE_TYPES.includes(body.insuranceType)) {
    errors.push(`Insurance type must be one of: ${INSURANCE_TYPES.join(', ')}`);
  }
  return errors;
}

function validatePatientUpdate(body) {
  const errors = [];
  if (body?.age !== undefined) {
    const age = Number(body.age);
    if (!Number.isFinite(age) || age < 0 || age > 130) {
      errors.push('Age must be a number between 0 and 130');
    }
  }
  if (body?.gender !== undefined && !GENDERS.includes(body.gender)) {
    errors.push(`Gender must be one of: ${GENDERS.join(', ')}`);
  }
  if (body?.bloodGroup !== undefined && !BLOOD_GROUPS.includes(body.bloodGroup)) {
    errors.push(`Blood group must be one of: ${BLOOD_GROUPS.join(', ')}`);
  }
  if (body?.insuranceType !== undefined && !INSURANCE_TYPES.includes(body.insuranceType)) {
    errors.push(`Insurance type must be one of: ${INSURANCE_TYPES.join(', ')}`);
  }
  return errors;
}

module.exports = {
  validatePatientCreate,
  validatePatientUpdate,
};
