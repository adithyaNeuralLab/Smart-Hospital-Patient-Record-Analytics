const crypto = require('crypto');
const { getJwtSecret } = require('../config/env');

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function deriveAesKey() {
  const rawKey = process.env.FIELD_ENCRYPTION_KEY || getJwtSecret();
  return crypto.createHash('sha256').update(String(rawKey)).digest();
}

/**
 * AES-256-GCM field-level encryption for sensitive medical strings.
 */
function encryptField(plaintext) {
  if (plaintext == null || plaintext === '') return '';
  const key = deriveAesKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc:v1:${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

function decryptField(ciphertext) {
  if (!ciphertext || typeof ciphertext !== 'string') return ciphertext || '';
  if (!ciphertext.startsWith('enc:v1:')) return ciphertext;
  try {
    const [, , ivHex, tagHex, dataHex] = ciphertext.split(':');
    const key = deriveAesKey();
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataHex, 'hex')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  } catch {
    return '[Encrypted Data]';
  }
}

/**
 * Encrypts / decrypts full JSON backup payloads with AES-256-GCM.
 */
function encryptBackupPayload(jsonObj) {
  return encryptField(JSON.stringify(jsonObj));
}

function decryptBackupPayload(encryptedString) {
  const plain = decryptField(encryptedString);
  return JSON.parse(plain);
}

/**
 * RFC-6238 TOTP (Google Authenticator compatible) using pure Node crypto.
 */
function generateTotpSecret(length = 20) {
  const bytes = crypto.randomBytes(length);
  let secret = '';
  for (let i = 0; i < bytes.length; i++) {
    secret += BASE32_ALPHABET[bytes[i] % 32];
  }
  return secret;
}

function base32Decode(str) {
  const clean = String(str).toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const output = [];
  for (const ch of clean) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      output.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(output);
}

function computeTotpAtCounter(secret, counter) {
  const key = base32Decode(secret);
  const buf = Buffer.alloc(8);
  buf.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
  buf.writeUInt32BE(counter >>> 0, 4);
  const hmac = crypto.createHmac('sha1', key).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(code % 1000000).padStart(6, '0');
}

function verifyTotp(secret, token, windowSteps = 1) {
  if (!secret || !token) return false;
  const cleanToken = String(token).replace(/\s+/g, '');
  if (!/^\d{6}$/.test(cleanToken)) return false;
  const currentCounter = Math.floor(Date.now() / 1000 / 30);
  for (let w = -windowSteps; w <= windowSteps; w++) {
    if (computeTotpAtCounter(secret, currentCounter + w) === cleanToken) {
      return true;
    }
  }
  return false;
}

function buildOtpAuthUri(email, secret, issuer = 'SmartHospital') {
  const label = encodeURIComponent(`${issuer}:${email}`);
  return `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
}

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function generateRandomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

function generateSixDigitOtp() {
  return String(crypto.randomInt(100000, 999999));
}

module.exports = {
  encryptField,
  decryptField,
  encryptBackupPayload,
  decryptBackupPayload,
  generateTotpSecret,
  computeTotpAtCounter,
  verifyTotp,
  buildOtpAuthUri,
  hashToken,
  generateRandomToken,
  generateSixDigitOtp,
};
