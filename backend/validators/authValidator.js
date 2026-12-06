const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateLogin(body) {
  const errors = [];
  if (!body || typeof body.email !== 'string' || !EMAIL_REGEX.test(body.email.trim())) {
    errors.push('Valid email address is required');
  }
  if (!body || typeof body.password !== 'string' || body.password.length === 0) {
    errors.push('Password is required');
  }
  return errors;
}

function validateRegister(body) {
  const errors = [];
  if (!body || typeof body.email !== 'string' || !EMAIL_REGEX.test(body.email.trim())) {
    errors.push('Valid email address is required');
  }
  if (!body || typeof body.password !== 'string' || body.password.length < 6) {
    errors.push('Password must be at least 6 characters long');
  }
  if (body?.password && body.password.length > 128) {
    errors.push('Password must not exceed 128 characters');
  }
  const hasName =
    (typeof body?.name === 'string' && body.name.trim().length >= 2) ||
    (typeof body?.firstName === 'string' && body.firstName.trim().length >= 2);
  if (!hasName) {
    errors.push('Name must be at least 2 characters');
  }
  if (body?.age !== undefined && body.age !== '') {
    const ageNum = Number(body.age);
    if (!Number.isFinite(ageNum) || ageNum < 0 || ageNum > 130) {
      errors.push('Age must be between 0 and 130');
    }
  }
  return errors;
}

function validateChangePassword(body) {
  const errors = [];
  if (!body || typeof body.currentPassword !== 'string' || !body.currentPassword) {
    errors.push('Current password is required');
  }
  if (!body || typeof body.newPassword !== 'string' || body.newPassword.length < 6) {
    errors.push('New password must be at least 6 characters long');
  }
  return errors;
}

module.exports = {
  validateLogin,
  validateRegister,
  validateChangePassword,
};
