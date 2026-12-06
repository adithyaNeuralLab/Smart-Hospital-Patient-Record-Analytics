const helmet = require('helmet');
const { isValidObjectId } = require('../utils/queryHelper');

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Recursively strips MongoDB operator keys (starting with '$', containing '.')
 * and prototype-pollution keys from untrusted input objects.
 */
function sanitizeValue(value) {
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const clean = {};
    for (const key of Object.keys(value)) {
      if (FORBIDDEN_KEYS.has(key) || key.startsWith('$') || key.includes('.')) {
        continue;
      }
      clean[key] = sanitizeValue(value[key]);
    }
    return clean;
  }
  return value;
}

/**
 * Express middleware that sanitizes req.body, req.query, and req.params
 * against NoSQL operator injection and prototype pollution.
 */
function sanitizeRequest(req, res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    const sanitizedQuery = sanitizeValue(req.query);
    for (const key of Object.keys(req.query)) {
      delete req.query[key];
    }
    Object.assign(req.query, sanitizedQuery);
  }
  if (req.params && typeof req.params === 'object') {
    const sanitizedParams = sanitizeValue(req.params);
    for (const key of Object.keys(req.params)) {
      delete req.params[key];
    }
    Object.assign(req.params, sanitizedParams);
  }
  next();
}

/**
 * Middleware factory to validate MongoDB ObjectId route parameters.
 */
function validateObjectIdParam(paramName = 'id') {
  return (req, res, next) => {
    const val = req.params[paramName];
    if (!isValidObjectId(val)) {
      return res.status(400).json({ message: `Invalid ${paramName} identifier format` });
    }
    next();
  };
}

/**
 * Configured Helmet security headers middleware.
 */
const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
      imgSrc: ["'self'", 'data:', 'blob:'],
      connectSrc: ["'self'"],
    },
  },
  crossOriginEmbedderPolicy: false,
});

module.exports = {
  sanitizeValue,
  sanitizeRequest,
  validateObjectIdParam,
  securityHeaders,
};
