const mongoose = require('mongoose');
const { CONSENT_TYPES } = require('../config/constants');

const consentSchema = new mongoose.Schema(
  {
    consentId: { type: String, required: true, unique: true, index: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true },
    consentType: { type: String, enum: CONSENT_TYPES, required: true },
    title: { type: String, required: true },
    granted: { type: Boolean, default: true },
    signedByName: { type: String, required: true },
    signedAt: { type: Date, default: Date.now },
    revokedAt: { type: Date },
    authorizedHospitals: { type: [String], default: [] },
    privacyPreferences: {
      shareWithResearch: { type: Boolean, default: false },
      shareWithExternalHospitals: { type: Boolean, default: true },
      allowSmsWhatsapp: { type: Boolean, default: true },
    },
    accessHistory: [
      {
        accessedBy: { type: String, required: true },
        purpose: { type: String, default: '' },
        accessedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Consent', consentSchema);
