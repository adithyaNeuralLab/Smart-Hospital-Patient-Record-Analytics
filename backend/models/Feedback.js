const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema(
  {
    ticketId: { type: String, required: true, unique: true, index: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient' },
    patientName: { type: String, required: true },
    category: { type: String, enum: ['Doctor Review', 'Service Quality', 'Billing', 'Facility', 'Grievance'], default: 'Service Quality' },
    doctorName: { type: String, default: '' },
    department: { type: String, default: 'General Medicine' },
    rating: { type: Number, min: 1, max: 5, default: 5 },
    comments: { type: String, required: true },
    status: { type: String, enum: ['Open', 'In Progress', 'Resolved'], default: 'Open', index: true },
    resolutionNotes: { type: String, default: '' },
    resolvedBy: { type: String, default: '' },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Feedback', feedbackSchema);
