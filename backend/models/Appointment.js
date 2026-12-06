const mongoose = require('mongoose');
const { APPOINTMENT_TYPES, APPOINTMENT_STATUSES, RECURRENCE_PATTERNS } = require('../config/constants');

const appointmentSchema = new mongoose.Schema(
  {
    appointmentId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
      index: true,
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
    },
    branchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
    },
    doctorName: {
      type: String,
      required: [true, 'Doctor name is required'],
      trim: true,
      index: true,
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      trim: true,
      index: true,
    },
    appointmentDate: {
      type: Date,
      required: [true, 'Appointment date is required'],
      index: true,
    },
    timeSlot: {
      type: String,
      required: [true, 'Time slot is required'],
      default: '10:00 AM',
      trim: true,
    },
    type: {
      type: String,
      enum: APPOINTMENT_TYPES,
      default: 'Consultation',
    },
    status: {
      type: String,
      enum: APPOINTMENT_STATUSES,
      default: 'Scheduled',
      index: true,
    },
    queueToken: {
      type: String,
      default: '',
    },
    estimatedWaitMinutes: {
      type: Number,
      default: 15,
    },
    waitlisted: {
      type: Boolean,
      default: false,
    },
    recurrencePattern: {
      type: String,
      enum: RECURRENCE_PATTERNS,
      default: 'None',
    },
    reminderChannels: {
      type: [String],
      default: ['Email'],
    },
    reminderSentAt: {
      type: Date,
    },
    telemedicineRoomId: {
      type: String,
      default: '',
    },
    reason: {
      type: String,
      default: '',
      trim: true,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

appointmentSchema.index({ appointmentDate: -1, status: 1 });
appointmentSchema.index({ department: 1, appointmentDate: -1 });

module.exports = mongoose.model('Appointment', appointmentSchema);
