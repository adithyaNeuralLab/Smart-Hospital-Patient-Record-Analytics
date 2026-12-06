const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Patient = require('../models/Patient');
const Session = require('../models/Session');
const { getJwtSecret, JWT_EXPIRES_IN } = require('../config/env');
const { STAFF_ROLES, LANGUAGES } = require('../config/constants');
const { generateUniqueId } = require('../utils/idGenerator');
const {
  generateTotpSecret,
  verifyTotp,
  buildOtpAuthUri,
  hashToken,
  generateRandomToken,
  generateSixDigitOtp,
} = require('../utils/cryptoHelper');
const { recordAuditEvent } = require('../middleware/auditMiddleware');

const generateAccessToken = (id) => {
  return jwt.sign({ id }, getJwtSecret(), {
    expiresIn: JWT_EXPIRES_IN,
  });
};

async function createSessionTokens(user, req) {
  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRandomToken(32);
  const refreshTokenHash = hashToken(refreshToken);
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  const session = await Session.create({
    userId: user._id,
    refreshTokenHash,
    deviceName: req.headers['x-device-name'] || 'Web Browser',
    userAgent: String(req.headers['user-agent'] || '').slice(0, 200),
    ipAddress: req.ip || req.socket?.remoteAddress || '127.0.0.1',
    expiresAt,
  });

  return { accessToken, refreshToken, sessionId: session._id };
}

// @desc    Auth user & get token (supports optional 2FA TOTP)
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
  try {
    const { email, password, totpCode } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({ email: normalizedEmail });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      await recordAuditEvent({
        action: 'LOGIN_FAILED',
        resourceType: 'Auth',
        details: `Failed login attempt for ${normalizedEmail}`,
        statusCode: 401,
        ipAddress: req.ip,
      });
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (user.twoFactorEnabled) {
      if (!totpCode) {
        return res.status(200).json({
          requiresTwoFactor: true,
          message: 'Two-factor authentication code required',
        });
      }
      if (!verifyTotp(user.twoFactorSecret, totpCode)) {
        return res.status(401).json({ message: 'Invalid two-factor authentication code' });
      }
    }

    const { accessToken, refreshToken, sessionId } = await createSessionTokens(user, req);

    await recordAuditEvent({
      user,
      action: 'LOGIN_SUCCESS',
      resourceType: 'Auth',
      resourceId: user._id,
      statusCode: 200,
      ipAddress: req.ip,
    });

    return res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
      branchId: user.branchId,
      permissions: user.permissions,
      patientId: user.patientId,
      twoFactorEnabled: user.twoFactorEnabled,
      emailVerified: user.emailVerified,
      preferredLanguage: user.preferredLanguage || 'en',
      sessionId,
      token: accessToken,
      refreshToken,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Authentication failed' });
  }
};

// @desc    Public self-registration (strictly restricted to 'patient' role)
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      firstName,
      lastName,
      age,
      gender,
      bloodGroup,
      phone,
      city,
    } = req.body;

    const normalizedEmail = email.trim().toLowerCase();
    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(400).json({ message: 'User with this email already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const parsedAge = Number(age) || 30;
    const approxDob = new Date();
    approxDob.setFullYear(approxDob.getFullYear() - parsedAge);

    const patientId = await generateUniqueId(Patient, 'patientId', 'PAT');
    const resolvedFirstName = (firstName || (name ? name.trim().split(' ')[0] : '') || 'Patient').trim();
    const resolvedLastName = (lastName || (name ? name.trim().split(' ').slice(1).join(' ') : '') || '').trim();

    const newPatient = await Patient.create({
      patientId,
      firstName: resolvedFirstName,
      lastName: resolvedLastName,
      age: parsedAge,
      gender: ['Male', 'Female', 'Other'].includes(gender) ? gender : 'Male',
      dateOfBirth: approxDob,
      bloodGroup: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].includes(bloodGroup) ? bloodGroup : 'O+',
      phone: phone ? String(phone).trim() : `98${Math.floor(10000000 + Math.random() * 90000000)}`,
      email: normalizedEmail,
      city: city ? String(city).trim() : 'Mumbai',
      insuranceType: 'Self-Pay',
    });

    const displayName = (name && name.trim()) || `${resolvedFirstName} ${resolvedLastName}`.trim() || 'Patient Account';

    const user = await User.create({
      name: displayName,
      email: normalizedEmail,
      password: hashedPassword,
      role: 'patient',
      department: 'Outpatient',
      patientId: newPatient._id,
    });

    const { accessToken, refreshToken, sessionId } = await createSessionTokens(user, req);

    return res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
      patientId: user.patientId,
      preferredLanguage: user.preferredLanguage || 'en',
      sessionId,
      token: accessToken,
      refreshToken,
    });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

// @desc    Rotate refresh token & issue new access token
// @route   POST /api/auth/refresh
// @access  Public
const refreshAccessToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken || typeof refreshToken !== 'string') {
      return res.status(400).json({ message: 'Refresh token is required' });
    }

    const tokenHash = hashToken(refreshToken);
    const session = await Session.findOne({
      refreshTokenHash: tokenHash,
      revoked: false,
      expiresAt: mongoose.trusted({ $gt: new Date() }),
    });

    if (!session) {
      return res.status(401).json({ message: 'Invalid or expired refresh token' });
    }

    const user = await User.findById(session.userId).select('-password');
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    // Rotate refresh token
    const nextRefresh = generateRandomToken(32);
    session.refreshTokenHash = hashToken(nextRefresh);
    session.lastActiveAt = new Date();
    await session.save();

    return res.json({
      token: generateAccessToken(user._id),
      refreshToken: nextRefresh,
      sessionId: session._id,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to refresh token' });
  }
};

// @desc    Setup TOTP Two-Factor Authentication
// @route   POST /api/auth/2fa/setup
// @access  Private
const setupTwoFactor = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const secret = generateTotpSecret();
    user.twoFactorSecret = secret;
    await user.save();

    return res.json({
      secret,
      otpauthUri: buildOtpAuthUri(user.email, secret),
      message: 'Scan or enter this secret into your authenticator app, then verify with a 6-digit code.',
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Enable or Disable 2FA after verifying code
// @route   POST /api/auth/2fa/verify
// @access  Private
const verifyAndToggleTwoFactor = async (req, res) => {
  try {
    const { token, enable = true } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (enable) {
      if (!verifyTotp(user.twoFactorSecret, token)) {
        return res.status(400).json({ message: 'Invalid 6-digit verification code' });
      }
      user.twoFactorEnabled = true;
    } else {
      user.twoFactorEnabled = false;
      user.twoFactorSecret = '';
    }
    await user.save();

    await recordAuditEvent({
      user,
      action: enable ? '2FA_ENABLED' : '2FA_DISABLED',
      resourceType: 'Auth',
      resourceId: user._id,
    });

    return res.json({ twoFactorEnabled: user.twoFactorEnabled });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Request Email OTP Verification
// @route   POST /api/auth/otp/request
// @access  Private
const requestEmailOtp = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const otp = generateSixDigitOtp();
    user.emailOtpHash = hashToken(otp);
    user.emailOtpExpires = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    // In local/dev mode without SMTP, expose previewOtp in response for verification testing
    return res.json({
      message: `Verification OTP dispatched to ${user.email}`,
      ...(process.env.NODE_ENV !== 'production' && { previewOtp: otp }),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Verify Email OTP
// @route   POST /api/auth/otp/verify
// @access  Private
const verifyEmailOtp = async (req, res) => {
  try {
    const { otp } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (!user.emailOtpHash || !user.emailOtpExpires || user.emailOtpExpires < new Date()) {
      return res.status(400).json({ message: 'OTP expired or not requested' });
    }
    if (hashToken(String(otp).trim()) !== user.emailOtpHash) {
      return res.status(400).json({ message: 'Invalid OTP code' });
    }

    user.emailVerified = true;
    user.emailOtpHash = '';
    user.emailOtpExpires = null;
    await user.save();

    return res.json({ emailVerified: true, message: 'Email verified successfully' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    List active device sessions
// @route   GET /api/auth/sessions
// @access  Private
const getSessions = async (req, res) => {
  try {
    const sessions = await Session.find({
      userId: req.user._id,
      revoked: false,
      expiresAt: mongoose.trusted({ $gt: new Date() }),
    })
      .select('-refreshTokenHash')
      .sort({ lastActiveAt: -1 });
    return res.json(sessions);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Revoke a device session
// @route   DELETE /api/auth/sessions/:id
// @access  Private
const revokeSession = async (req, res) => {
  try {
    const session = await Session.findOne({ _id: req.params.id, userId: req.user._id });
    if (!session) return res.status(404).json({ message: 'Session not found' });
    session.revoked = true;
    await session.save();
    return res.json({ message: 'Session revoked' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Create staff user (Super Admin / Admin / Doctor / Nurse / Pharmacist / Lab Tech)
// @route   POST /api/auth/staff
// @access  Private (Admin / Super Admin)
const createStaffUser = async (req, res) => {
  try {
    const { name, email, password, role, department, branchId, permissions } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    if (!STAFF_ROLES.includes(role)) {
      return res.status(400).json({ message: `Staff role must be one of: ${STAFF_ROLES.join(', ')}` });
    }

    if (role === 'super_admin' && req.user.role !== 'super_admin') {
      return res.status(403).json({ message: 'Only a super_admin can create another super_admin account' });
    }

    const exists = await User.findOne({ email: normalizedEmail });
    if (exists) {
      return res.status(400).json({ message: 'User with this email already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role,
      department: department || (role === 'admin' ? 'Administration' : 'General Medicine'),
      branchId: branchId || undefined,
      permissions: Array.isArray(permissions) ? permissions : [],
    });

    return res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
      branchId: user.branchId,
      permissions: user.permissions,
      createdAt: user.createdAt,
    });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

// @desc    List staff accounts - Admin only
// @route   GET /api/auth/staff
// @access  Private (Admin)
const getStaffUsers = async (req, res) => {
  try {
    const users = await User.find({ role: mongoose.trusted({ $in: STAFF_ROLES }) })
      .select('-password -twoFactorSecret -emailOtpHash')
      .populate('branchId', 'name branchCode city')
      .sort({ createdAt: -1 });
    return res.json(users);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password -twoFactorSecret -emailOtpHash');
    return res.json(user);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Update user language preference
// @route   PUT /api/auth/preferences
// @access  Private
const updatePreferences = async (req, res) => {
  try {
    const { preferredLanguage } = req.body;
    if (!LANGUAGES.includes(preferredLanguage)) {
      return res.status(400).json({ message: 'Unsupported language' });
    }
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { preferredLanguage },
      { new: true }
    ).select('-password -twoFactorSecret -emailOtpHash');
    return res.json(user);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Change authenticated user password
// @route   PUT /api/auth/password
// @access  Private
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id);

    if (!user || !(await bcrypt.compare(currentPassword, user.password))) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();

    await recordAuditEvent({
      user,
      action: 'PASSWORD_CHANGED',
      resourceType: 'Auth',
      resourceId: user._id,
    });

    return res.json({ message: 'Password updated successfully' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  loginUser,
  registerUser,
  refreshAccessToken,
  setupTwoFactor,
  verifyAndToggleTwoFactor,
  requestEmailOtp,
  verifyEmailOtp,
  getSessions,
  revokeSession,
  createStaffUser,
  getStaffUsers,
  getMe,
  updatePreferences,
  changePassword,
};
