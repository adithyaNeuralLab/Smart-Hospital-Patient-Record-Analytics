const rateLimit = require('express-rate-limit');

const isRateLimitDisabled = () => process.env.DISABLE_RATE_LIMIT === 'true';

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.AUTH_RATE_LIMIT_MAX, 10) || 25,
  standardHeaders: true,
  legacyHeaders: false,
  skip: isRateLimitDisabled,
  message: {
    message: 'Too many authentication attempts. Please try again after 15 minutes.',
  },
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.API_RATE_LIMIT_MAX, 10) || 600,
  standardHeaders: true,
  legacyHeaders: false,
  skip: isRateLimitDisabled,
  message: {
    message: 'Rate limit exceeded. Please slow down your requests.',
  },
});

module.exports = {
  authLimiter,
  apiLimiter,
};
