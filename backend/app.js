const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');
const { getCorsOrigins, NODE_ENV } = require('./config/env');
const { securityHeaders, sanitizeRequest } = require('./middleware/securityMiddleware');
const { apiLimiter } = require('./middleware/rateLimitMiddleware');
const { errorHandler } = require('./middleware/errorMiddleware');

function createApp(options = {}) {
  const app = express();

  app.set('trust proxy', 1);

  // Security Headers (Helmet)
  app.use(securityHeaders);

  // CORS with strict allowed origins (plus same-origin / non-browser clients)
  const allowedOrigins = getCorsOrigins();
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin) || NODE_ENV !== 'production') {
          return callback(null, true);
        }
        return callback(new Error('CORS: Origin not allowed'));
      },
      credentials: true,
    })
  );

  // Body parsing with strict size limit
  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: false, limit: '100kb' }));

  // Request sanitization against NoSQL injection & prototype pollution
  app.use(sanitizeRequest);

  // General API rate limiter
  app.use('/api', apiLimiter);

  // Health Check endpoint
  app.get('/api/health', (req, res) => {
    const dbState = mongoose.connection.readyState;
    const stateMap = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };
    res.status(dbState === 1 ? 200 : 503).json({
      status: dbState === 1 ? 'ok' : 'degraded',
      database: stateMap[dbState] || 'unknown',
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  // API Routes
  app.use('/api/auth', require('./routes/authRoutes'));
  app.use('/api/patients', require('./routes/patientRoutes'));
  app.use('/api/doctors', require('./routes/doctorRoutes'));
  app.use('/api/medical-records', require('./routes/medicalRecordRoutes'));
  app.use('/api/labs', require('./routes/labRoutes'));
  app.use('/api/admissions', require('./routes/admissionRoutes'));
  app.use('/api/prescriptions', require('./routes/prescriptionRoutes'));
  app.use('/api/appointments', require('./routes/appointmentRoutes'));
  app.use('/api/billing', require('./routes/billingRoutes'));
  app.use('/api/analytics', require('./routes/analyticsRoutes'));

  // Optional static frontend serving (for production / standalone .exe)
  const staticDir = options.staticDir || process.env.STATIC_FRONTEND_DIR || path.resolve(__dirname, '../../frontend/dist');
  const serveStatic = options.serveStatic ?? (process.env.SERVE_STATIC === 'true' || NODE_ENV === 'production');

  if (serveStatic && fs.existsSync(staticDir)) {
    app.use(express.static(staticDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      return res.sendFile(path.join(staticDir, 'index.html'));
    });
  } else {
    app.get('/', (req, res) => {
      res.json({
        message: 'Smart Hospital Patient Record & Big Data Analytics API is running',
        version: '2.0.0',
        endpoints: [
          '/api/health',
          '/api/auth/login',
          '/api/patients',
          '/api/doctors',
          '/api/medical-records',
          '/api/labs',
          '/api/admissions',
          '/api/prescriptions',
          '/api/appointments',
          '/api/billing',
          '/api/analytics/overview',
        ],
      });
    });
  }

  // 404 handler for unmatched API routes
  app.use('/api/*', (req, res) => {
    res.status(404).json({ message: `API route not found: ${req.originalUrl}` });
  });

  // Global error handler
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
