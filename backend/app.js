const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');
const swaggerUi = require('swagger-ui-express');
const openApiSpec = require('./docs/openapi');
const { getCorsOrigins, NODE_ENV } = require('./config/env');
const { securityHeaders, sanitizeRequest } = require('./middleware/securityMiddleware');
const { apiLimiter } = require('./middleware/rateLimitMiddleware');
const { errorHandler } = require('./middleware/errorMiddleware');
const metricsTracker = require('./utils/metricsTracker');

function createApp(options = {}) {
  const app = express();

  app.set('trust proxy', 1);

  // Request latency & monitoring metrics
  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      metricsTracker.recordRequest(req, res, Date.now() - start);
    });
    next();
  });

  // Security Headers (Helmet)
  app.use(securityHeaders);

  // CORS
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

  // Body parsing with bounded limit (allows modest base64 EHR/imaging uploads up to 2mb)
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: false, limit: '2mb' }));

  // Sanitization against NoSQL injection & prototype pollution
  app.use(sanitizeRequest);

  // Rate limiting
  app.use('/api', apiLimiter);

  // Health Check endpoint
  app.get('/api/health', (req, res) => {
    const dbState = mongoose.connection.readyState;
    const stateMap = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };
    res.status(dbState === 1 ? 200 : 503).json({
      status: dbState === 1 ? 'ok' : 'degraded',
      version: '3.0.0',
      database: stateMap[dbState] || 'unknown',
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  // Swagger / OpenAPI Interactive Documentation (safe fallback for SEA standalone binary)
  app.get('/api/openapi.json', (req, res) => res.json(openApiSpec));
  try {
    const swaggerDistPath = require.resolve('swagger-ui-dist');
    if (fs.existsSync(swaggerDistPath)) {
      app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));
    } else {
      throw new Error('swagger-ui-dist path unavailable');
    }
  } catch {
    app.get('/api/docs', (req, res) => {
      res.type('html').send(`<!doctype html><html><head><title>Smart Hospital HIMS API Docs</title></head><body style="font-family:system-ui;padding:24px;max-width:860px;margin:auto"><h1>Smart Hospital HIMS API v3.0.0</h1><p>OpenAPI 3.0.3 JSON Spec: <a href="/api/openapi.json">/api/openapi.json</a></p></body></html>`);
    });
  }

  // Core & Clinical API Routes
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

  // Enterprise HIMS API Routes
  app.use('/api/ai', require('./routes/aiRoutes'));
  app.use('/api/ehr', require('./routes/ehrRoutes'));
  app.use('/api/pharmacy', require('./routes/pharmacyRoutes'));
  app.use('/api/inpatient', require('./routes/inpatientRoutes'));
  app.use('/api/emergency', require('./routes/emergencyRoutes'));
  app.use('/api/staff', require('./routes/staffRoutes'));
  app.use('/api/assets', require('./routes/assetRoutes'));
  app.use('/api/engagement', require('./routes/engagementRoutes'));
  app.use('/api/network', require('./routes/branchRoutes'));
  app.use('/api/reports', require('./routes/reportRoutes'));
  app.use('/api/system', require('./routes/systemRoutes'));

  // Static frontend serving (production / standalone .exe)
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
        message: 'Smart Hospital HIMS & Big Data Analytics API v3.0 is running',
        docs: '/api/docs',
        health: '/api/health',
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
