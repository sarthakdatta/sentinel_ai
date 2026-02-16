const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const passport = require('passport');
const session = require('express-session');
require('dotenv').config();

// Initialize Sentry (must be first)
const { initializeSentry, errorHandler: sentryErrorHandler, requestHandler, tracingHandler } = require('./lib/sentry');
initializeSentry();

const authRoutes = require('./routes/auth');
const scanRoutes = require('./routes/scans');
const reportRoutes = require('./routes/reports');
const stripeRoutes = require('./routes/stripe');
const alertsRoutes = require('./routes/alerts');
const schedulesRoutes = require('./routes/schedules');
const websitesRoutes = require('./routes/websites');
const waitlistRoutes = require('./routes/waitlist');
const scheduler = require('./services/scheduler');
const autoScheduler = require('./services/autoScheduler');
const emailWorker = require('./workers/emailWorker');

const app = express();
const PORT = process.env.PORT || 3001;

// Sentry request handler (must be first middleware)
if (process.env.SENTRY_DSN) {
  app.use(requestHandler());
  app.use(tracingHandler());
}

// Middleware
app.use(helmet());
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    const allowedOrigins = [
      process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
      'http://localhost:3000',
      'http://127.0.0.1:3000',
      'https://sentinel-ai-teal.vercel.app',
      'https://sentinel-agency.com',
      'https://www.sentinel-agency.com',
    ];
    
    // Also allow any vercel.app subdomain for preview deployments
    const isVercelPreview = origin && origin.endsWith('.vercel.app');
    
    if (allowedOrigins.includes(origin) || isVercelPreview || process.env.NODE_ENV === 'development') {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
}));

// Session middleware for OAuth (if using sessions)
app.use(session({
  secret: process.env.SESSION_SECRET || 'your-secret-key-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: process.env.NODE_ENV === 'production' }
}));

// Initialize Passport
app.use(passport.initialize());
app.use(passport.session());

// Apply raw body parser for Stripe webhook (must be before JSON parser)
app.use('/api/stripe/webhook', express.raw({ type: 'application/json' }));

// Apply JSON parsing middleware for all other routes
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate limiting - Smart configuration by endpoint type
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'production' ? 20 : 100, // Allow more login attempts
  skipSuccessfulRequests: true, // Only count failed login attempts
  message: { error: 'Too many login attempts. Please wait 15 minutes and try again.' }
});

const scanLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: process.env.NODE_ENV === 'production' ? 50 : 200, // 50 scans/hour in prod
  message: { error: 'Scan limit reached. Please wait before creating more scans.' }
});

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'production' ? 2000 : 5000, // 4x more requests allowed
  message: { error: 'Too many requests. Please wait a moment and try again.' }
});

// Apply rate limiters to specific endpoints
app.use('/api/auth/login', loginLimiter);
app.use('/api/auth/register', loginLimiter);
app.use('/api/scans', scanLimiter);
app.use('/api/', generalLimiter); // Fallback for all other API routes

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Root route
app.get('/', (req, res) => {
  res.json({ 
    message: 'Sentinel API',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      auth: '/api/auth',
      scans: '/api/scans',
      reports: '/api/reports',
      stripe: '/api/stripe'
    }
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/scans', scanRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/stripe', stripeRoutes);
app.use('/api/alerts', alertsRoutes);
app.use('/api/schedules', schedulesRoutes);
app.use('/api/websites', websitesRoutes);
app.use('/api/teams', require('./routes/teams'));
app.use('/api/webhooks', require('./routes/webhooks'));
app.use('/api/waitlist', waitlistRoutes);

// Sentry error handler (must be before custom error handler)
if (process.env.SENTRY_DSN) {
  app.use(sentryErrorHandler());
}

// Error handling
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ 
    error: 'Route not found',
    path: req.path,
    method: req.method,
    availableRoutes: {
      health: 'GET /health',
      root: 'GET /',
      auth: {
        register: 'POST /api/auth/register',
        login: 'POST /api/auth/login',
        me: 'GET /api/auth/me'
      },
      scans: {
        create: 'POST /api/scans',
        list: 'GET /api/scans',
        get: 'GET /api/scans/:id'
      },
      reports: {
        get: 'GET /api/reports/:scanId'
      }
    }
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  
  // Start the scan scheduler (only if enabled)
  if (process.env.ENABLE_SCHEDULER === 'true') {
    scheduler.startScheduler();
  }
  
  // Start the auto-scheduler for automated plan-based scanning
  // Runs daily to check which paid users are due for their next automated scan
  if (process.env.ENABLE_AUTO_SCHEDULER !== 'false') {
    autoScheduler.startAutoScheduler();
  }
  
  // Start the email scheduler (only if enabled)
  // Can also be run as a separate worker process: node server/workers/emailWorker.js
  if (process.env.ENABLE_EMAIL_SCHEDULER === 'true') {
    emailWorker.startEmailScheduler();
    console.log('📧 Email scheduler started');
  }
});

module.exports = app;

