const http = require('http');
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const { PORT, NODE_ENV } = require('./config/env');
const User = require('./models/User');
const { createApp } = require('./app');
const { initSocket } = require('./realtime/socketServer');
const { startBackgroundJobs } = require('./jobs/scheduler');
const logger = require('./utils/logger');

async function ensureDefaultUsers() {
  try {
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      logger.info('No users found in database. Initializing default system users...');
      const salt = await bcrypt.genSalt(10);

      await User.create([
        {
          name: 'Super Admin',
          email: 'superadmin@smarthospital.com',
          password: await bcrypt.hash(process.env.DEFAULT_ADMIN_PASSWORD || 'superadmin123', salt),
          role: 'super_admin',
          department: 'Central Administration',
        },
        {
          name: 'System Admin',
          email: 'admin@smarthospital.com',
          password: await bcrypt.hash(process.env.DEFAULT_ADMIN_PASSWORD || 'admin123', salt),
          role: 'admin',
          department: 'Administration',
        },
        {
          name: 'Dr. Sunita Rao',
          email: 'doctor@smarthospital.com',
          password: await bcrypt.hash(process.env.DEFAULT_DOCTOR_PASSWORD || 'doctor123', salt),
          role: 'doctor',
          department: 'General Medicine',
        },
      ]);
      logger.info('Default HIMS staff accounts initialized.');
    }
  } catch (err) {
    logger.error('User initialization error', err);
  }
}

async function startServer(options = {}) {
  await connectDB(options.mongoUri);
  await ensureDefaultUsers();

  const app = createApp(options);
  const httpServer = http.createServer(app);
  initSocket(httpServer);
  startBackgroundJobs();

  const port = options.port || PORT;

  return new Promise((resolve, reject) => {
    httpServer.once('error', reject);
    httpServer.listen(port, () => {
      logger.info(`Server running in ${NODE_ENV} mode on port ${port}`);
      resolve({ app, server: httpServer, port });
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
