const mongoose = require('mongoose');
const { MONGO_URI } = require('./env');
const logger = require('../utils/logger');

const connectDB = async (overrideUri) => {
  const localUri = 'mongodb://127.0.0.1:27017/smart_hospital';
  const rawUri = overrideUri || MONGO_URI;
  const targetUri =
    rawUri && !rawUri.includes('username:password')
      ? rawUri
      : localUri;

  // Enable Mongoose sanitizeFilter globally to mitigate NoSQL filter injection
  mongoose.set('sanitizeFilter', true);

  try {
    const conn = await mongoose.connect(targetUri, {
      serverSelectionTimeoutMS: 5000,
    });
    logger.info(`MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    logger.error(`MongoDB Connection Error (${targetUri})`, error);
    if (!overrideUri && targetUri !== localUri) {
      try {
        logger.info(`Attempting fallback connection to local MongoDB (${localUri})...`);
        const conn = await mongoose.connect(localUri, {
          serverSelectionTimeoutMS: 5000,
        });
        logger.info(`MongoDB Connected via Fallback: ${conn.connection.host}`);
        return conn;
      } catch (fallbackError) {
        logger.error('Local MongoDB Fallback Error', fallbackError);
      }
    }
    throw error;
  }
};

module.exports = connectDB;
