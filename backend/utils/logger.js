const { NODE_ENV } = require('../config/env');

const logger = {
  info: (message, meta) => {
    if (NODE_ENV === 'test') return;
    if (meta) {
      console.log(`[INFO] ${message}`, meta);
    } else {
      console.log(`[INFO] ${message}`);
    }
  },
  warn: (message, meta) => {
    if (NODE_ENV === 'test') return;
    if (meta) {
      console.warn(`[WARN] ${message}`, meta);
    } else {
      console.warn(`[WARN] ${message}`);
    }
  },
  error: (message, err) => {
    if (NODE_ENV === 'test') return;
    console.error(`[ERROR] ${message}`, err?.message || err || '');
  },
};

module.exports = logger;
