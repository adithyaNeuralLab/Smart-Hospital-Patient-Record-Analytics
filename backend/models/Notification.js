const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: ['Announcement', 'Appointment', 'Critical Lab', 'Prescription', 'Billing', 'Emergency', 'System'],
      default: 'Announcement',
      index: true,
    },
    channel: { type: String, enum: ['In-App', 'Email', 'SMS', 'WhatsApp'], default: 'In-App' },
    targetRole: { type: String, default: 'all', index: true },
    targetUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    priority: { type: String, enum: ['Normal', 'High', 'Critical'], default: 'Normal' },
    deliveryStatus: { type: String, enum: ['Delivered', 'Queued', 'Simulated'], default: 'Delivered' },
  },
  { timestamps: true }
);

notificationSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
