const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Patient = require('../models/Patient');
const { getJwtSecret, JWT_EXPIRES_IN } = require('../config/env');
const { generateUniqueId } = require('../utils/idGenerator');

const generateToken = (id) => {
  return jwt.sign({ id }, getJwtSecret(), {
    expiresIn: JWT_EXPIRES_IN,
  });
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({ email: normalizedEmail });

    if (user && (await bcrypt.compare(password, user.password))) {
      return res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        patientId: user.patientId,
        token: generateToken(user._id),
      });
    }

    return res.status(401).json({ message: 'Invalid email or password' });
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

    // Public registration is strictly locked to 'patient' to prevent privilege escalation
    const user = await User.create({
      name: displayName,
      email: normalizedEmail,
      password: hashedPassword,
      role: 'patient',
      department: 'Outpatient',
      patientId: newPatient._id,
    });

    return res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
      patientId: user.patientId,
      token: generateToken(user._id),
    });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

// @desc    Create staff user (Doctor / Admin) - Admin only
// @route   POST /api/auth/staff
// @access  Private (Admin)
const createStaffUser = async (req, res) => {
  try {
    const { name, email, password, role, department } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    if (!['admin', 'doctor'].includes(role)) {
      return res.status(400).json({ message: 'Staff role must be admin or doctor' });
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
    });

    return res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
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
    const users = await User.find({ role: { $in: ['admin', 'doctor'] } })
      .select('-password')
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
    const user = await User.findById(req.user._id).select('-password');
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

    return res.json({ message: 'Password updated successfully' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  loginUser,
  registerUser,
  createStaffUser,
  getStaffUsers,
  getMe,
  changePassword,
};
