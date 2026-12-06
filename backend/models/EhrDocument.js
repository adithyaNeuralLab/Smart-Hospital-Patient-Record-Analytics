const mongoose = require('mongoose');
const { EHR_DOC_TYPES } = require('../config/constants');

const ehrDocumentSchema = new mongoose.Schema(
  {
    documentId: { type: String, required: true, unique: true, index: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch' },
    docType: { type: String, enum: EHR_DOC_TYPES, default: 'Clinical Note', index: true },
    title: { type: String, required: true, trim: true },
    summary: { type: String, default: '' },
    doctorName: { type: String, default: 'Dr. General' },
    department: { type: String, default: 'General Medicine' },
    fileName: { type: String, default: '' },
    mimeType: { type: String, default: 'text/plain' },
    fileContentBase64: { type: String, default: '' },
    documentDate: { type: Date, default: Date.now, index: true },
    shareTokens: [
      {
        token: { type: String, required: true },
        targetHospital: { type: String, required: true },
        sharedBy: { type: String, default: '' },
        expiresAt: { type: Date, required: true },
        accessCount: { type: Number, default: 0 },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('EhrDocument', ehrDocumentSchema);
