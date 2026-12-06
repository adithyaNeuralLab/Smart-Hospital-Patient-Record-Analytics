const mongoose = require('mongoose');

const staffRecordSchema = new mongoose.Schema(
  {
    staffId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    role: { type: String, enum: ['Doctor', 'Nurse', 'Technician', 'Pharmacist', 'Admin'], required: true, index: true },
    department: { type: String, required: true, index: true },
    email: { type: String, required: true, lowercase: true },
    phone: { type: String, required: true },
    shift: { type: String, enum: ['Morning (08:00-16:00)', 'Evening (16:00-00:00)', 'Night (00:00-08:00)'], default: 'Morning (08:00-16:00)' },
    status: { type: String, enum: ['On Duty', 'Off Duty', 'On Leave'], default: 'On Duty', index: true },
    attendanceLogs: [
      {
        date: { type: String, required: true },
        checkIn: { type: String, default: '' },
        checkOut: { type: String, default: '' },
        status: { type: String, enum: ['Present', 'Late', 'Absent', 'Leave'], default: 'Present' },
      },
    ],
    leaveRequests: [
      {
        fromDate: { type: Date, required: true },
        toDate: { type: Date, required: true },
        reason: { type: String, default: '' },
        status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' },
      },
    ],
    performanceScore: { type: Number, default: 92, min: 0, max: 100 },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('StaffRecord', staffRecordSchema);
