const winston = require('winston');

// Define log format
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.printf(({ timestamp, level, message, ...metadata }) => {
    let msg = `${timestamp} [${level.toUpperCase()}]: ${message}`;
    if (Object.keys(metadata).length > 0) {
      msg += ` ${JSON.stringify(metadata)}`;
    }
    return msg;
  })
);

// JSON format for production (easier to parse in log aggregators)
const jsonFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

// Determine format based on environment
const format = process.env.NODE_ENV === 'production' ? jsonFormat : logFormat;

// Create logger instance
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || (process.env.NODE_ENV === 'production' ? 'info' : 'debug'),
  format,
  defaultMeta: { service: 'sentinel-api' },
  transports: [
    // Console output
    new winston.transports.Console({
      format: process.env.NODE_ENV === 'production' 
        ? format 
        : winston.format.combine(
            winston.format.colorize(),
            logFormat
          ),
    }),
  ],
  // Don't exit on error
  exitOnError: false,
});

// Add file transports in production
if (process.env.NODE_ENV === 'production' && process.env.LOG_FILE) {
  logger.add(new winston.transports.File({
    filename: process.env.LOG_FILE || '/var/log/sentinel/error.log',
    level: 'error',
    maxsize: 5242880, // 5MB
    maxFiles: 5,
  }));
  
  logger.add(new winston.transports.File({
    filename: process.env.LOG_FILE_ALL || '/var/log/sentinel/combined.log',
    maxsize: 5242880, // 5MB
    maxFiles: 5,
  }));
}

// Helper methods for structured logging
logger.scan = {
  started: (scanId, url, userId) => {
    logger.info('Scan started', { event: 'scan_started', scanId, url, userId });
  },
  completed: (scanId, riskScore, findingsCount, duration) => {
    logger.info('Scan completed', { 
      event: 'scan_completed', 
      scanId, 
      riskScore, 
      findingsCount,
      durationMs: duration,
    });
  },
  failed: (scanId, error) => {
    logger.error('Scan failed', { event: 'scan_failed', scanId, error: error.message });
  },
};

logger.auth = {
  login: (userId, email, method = 'password') => {
    logger.info('User logged in', { event: 'user_login', userId, email, method });
  },
  register: (userId, email) => {
    logger.info('User registered', { event: 'user_register', userId, email });
  },
  logout: (userId) => {
    logger.info('User logged out', { event: 'user_logout', userId });
  },
  failedLogin: (email, reason) => {
    logger.warn('Login failed', { event: 'login_failed', email, reason });
  },
};

logger.subscription = {
  created: (userId, plan) => {
    logger.info('Subscription created', { event: 'subscription_created', userId, plan });
  },
  updated: (userId, oldPlan, newPlan) => {
    logger.info('Subscription updated', { event: 'subscription_updated', userId, oldPlan, newPlan });
  },
  cancelled: (userId, plan) => {
    logger.info('Subscription cancelled', { event: 'subscription_cancelled', userId, plan });
  },
};

logger.api = {
  request: (req) => {
    logger.debug('API request', {
      event: 'api_request',
      method: req.method,
      path: req.path,
      userId: req.user?.id,
      ip: req.ip,
    });
  },
  response: (req, statusCode, duration) => {
    const level = statusCode >= 500 ? 'error' : statusCode >= 400 ? 'warn' : 'debug';
    logger[level]('API response', {
      event: 'api_response',
      method: req.method,
      path: req.path,
      statusCode,
      durationMs: duration,
      userId: req.user?.id,
    });
  },
};

logger.email = {
  sent: (userId, emailType, messageId) => {
    logger.info('Email sent', { 
      event: 'email_sent', 
      userId, 
      emailType,
      messageId,
    });
  },
  failed: (userId, emailType, error) => {
    logger.error('Email failed', { 
      event: 'email_failed', 
      userId, 
      emailType,
      error: error?.message || error,
    });
  },
  skipped: (userId, emailType, reason) => {
    logger.debug('Email skipped', { 
      event: 'email_skipped', 
      userId, 
      emailType,
      reason,
    });
  },
  jobStarted: (jobType) => {
    logger.info('Email job started', { event: 'email_job_started', jobType });
  },
  jobCompleted: (jobType, processed, triggered, errors, durationMs) => {
    logger.info('Email job completed', { 
      event: 'email_job_completed', 
      jobType,
      processed,
      triggered,
      errors,
      durationMs,
    });
  },
};

module.exports = logger;






