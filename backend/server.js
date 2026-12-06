const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const { PORT, NODE_ENV } = require('./config/env');
const User = require('./models/User');
const { createApp } = require('./app');
const logger = require('./utils/logger');

async function ensureDefaultUsers() {
  try {
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      logger.info('No users found in database. Initializing default system users...');
      const salt = await bcrypt.genSalt(10);
      const adminPassword = await bcrypt.hash(process.env.DEFAULT_ADMIN_PASSWORD || 'admin123', salt);
      const doctorPassword = await bcrypt.hash(process.env.DEFAULT_DOCTOR_PASSWORD || 'doctor123', salt);

      await User.create([
        {
          name: 'System Admin',
          email: 'admin@smarthospital.com',
          password: adminPassword,
          role: 'admin',
          department: 'Administration',
        },
        {
          name: 'Dr. Sunita Rao',
          email: 'doctor@smarthospital.com',
          password: doctorPassword,
          role: 'doctor',
          department: 'General Medicine',
        },
      ]);
      logger.info('Default staff accounts initialized.');
    }
  } catch (err) {
    logger.error('User initialization error', err);
  }
}

async function startServer(options = {}) {
  await connectDB(options.mongoUri);
  await ensureDefaultUsers();

  const app = createApp(options);
  const port = options.port || PORT;

  return new Promise((resolve) => {
    const server = app.listen(port, () => {
      logger.info(`Server running in ${NODE_ENV} mode on port ${port}`);
      resolve({ app, server, port });
    });
  });
}

if (require.main === module) {
  startServer().catch((err) => {
    logger.error('Failed to start server', err);
    process.exit(1);
  });
}

module.exports = { startServer, ensureDefaultUsers };
