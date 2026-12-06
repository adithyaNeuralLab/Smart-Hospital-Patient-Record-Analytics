const mongoose = require('mongoose');
const { ROLES, LANGUAGES } = require('../config/constants');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
    },
    role: {
      type: String,
      enum: ROLES,
      default: 'doctor',
    },
    department: {
      type: String,
      default: 'General Medicine',
    },
    branchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
    },
    permissions: {
      type: [String],
      default: [],
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
    },
    twoFactorEnabled: {
      type: Boolean,
      default: false,
    },
    twoFactorSecret: {
      type: String,
      default: '',
    },
    emailVerified: {
      type: Boolean,
      default: true,
    },
    emailOtpHash: {
      type: String,
      default: '',
    },
    emailOtpExpires: {
      type: Date,
    },
    preferredLanguage: {
      type: String,
      enum: LANGUAGES,
      default: 'en',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('User', userSchema);
