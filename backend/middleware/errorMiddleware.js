const { NODE_ENV } = require('../config/env');
const logger = require('../utils/logger');

const errorHandler = (err, req, res, next) => {
  logger.error(`API Error on ${req.method} ${req.originalUrl}`, err);

  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Invalid identifier for field ${err.path}` });
  }

  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages[0] || 'Validation Error', errors: messages });
  }

  if (err.code === 11000) {
    const dupField = Object.keys(err.keyValue || {})[0] || 'field';
    return res.status(409).json({ message: `Duplicate value for ${dupField}` });
  }

  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Request payload too large' });
  }

  if (err.message && err.message.startsWith('CORS:')) {
    return res.status(403).json({ message: err.message });
  }

  const statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;

  res.status(statusCode).json({
    message: statusCode === 500 && NODE_ENV === 'production'
      ? 'Internal Server Error'
      : err.message || 'Internal Server Error',
    ...(NODE_ENV === 'development' && { stack: err.stack }),
  });
};

module.exports = { errorHandler };
