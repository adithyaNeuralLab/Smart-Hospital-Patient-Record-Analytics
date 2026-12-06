const crypto = require('crypto');
const path = require('path');
const dotenv = require('dotenv');

// Load backend/.env if present, then fallback to root .env
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const NODE_ENV = process.env.NODE_ENV || 'development';

// Ephemeral fallback secret for local dev/test only; production must set JWT_SECRET explicitly.
let ephemeralSecret = null;
function getJwtSecret() {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16) {
    return process.env.JWT_SECRET.trim();
  }
  if (NODE_ENV === 'production' && !process.env.ALLOW_EPHEMERAL_SECRET) {
    throw new Error('FATAL: JWT_SECRET environment variable must be at least 16 characters in production.');
  }
  if (!ephemeralSecret) {
    ephemeralSecret = crypto.randomBytes(32).toString('hex');
  }
  return ephemeralSecret;
}

function getCorsOrigins() {
  const raw = process.env.CORS_ORIGIN || 'http://localhost:3000,http://127.0.0.1:3000,http://localhost:5000';
  return raw
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
}

module.exports = {
  NODE_ENV,
  PORT: parseInt(process.env.PORT, 10) || 5000,
  MONGO_URI: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/smart_hospital',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  SEED_PATIENTS_COUNT: parseInt(process.env.SEED_PATIENTS_COUNT, 10) || 200,
  getJwtSecret,
  getCorsOrigins,
};
