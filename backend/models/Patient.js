const mongoose = require('mongoose');

const patientSchema = new mongoose.Schema(
  {
    patientId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    firstName: {
      type: String,
      required: [true, 'First name is required'],
      trim: true,
    },
    lastName: {
      type: String,
      default: '',
      trim: true,
    },
    age: {
      type: Number,
      required: [true, 'Age is required'],
      min: 0,
      max: 130,
    },
    gender: {
      type: String,
      required: true,
      enum: ['Male', 'Female', 'Other'],
    },
    dateOfBirth: {
      type: Date,
      required: true,
    },
    bloodGroup: {
      type: String,
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
      required: true,
    },
    phone: {
      type: String,
      required: true,
      index: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
    },
    address: {
      type: String,
      default: '',
    },
    city: {
      type: String,
      required: true,
      index: true,
    },
    state: {
      type: String,
      default: '',
    },
    emergencyContact: {
      name: { type: String, default: '' },
      relation: { type: String, default: '' },
      phone: { type: String, default: '' },
    },
    registrationDate: {
      type: Date,
      default: Date.now,
      index: true,
    },
    insuranceType: {
      type: String,
      enum: ['Government', 'Private', 'Self-Pay', 'Corporate'],
      default: 'Self-Pay',
    },
  },
  {
    timestamps: true,
  }
);

// Compound and text indexes for fast search & analytics aggregation
patientSchema.index({ firstName: 1, lastName: 1 });
patientSchema.index({ age: 1, gender: 1 });
patientSchema.index({ registrationDate: -1 });

module.exports = mongoose.model('Patient', patientSchema);
