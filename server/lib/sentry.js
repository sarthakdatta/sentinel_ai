const Sentry = require('@sentry/node');

/**
 * Initialize Sentry error tracking
 * Only initializes if SENTRY_DSN is set
 */
function initializeSentry() {
  const dsn = process.env.SENTRY_DSN;
  
  if (!dsn) {
    console.log('ℹ️  Sentry DSN not configured, error tracking disabled');
    return false;
  }
  
  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV || 'development',
    release: process.env.npm_package_version || '1.0.0',
    
    integrations: [
      // Enable HTTP request tracing
      Sentry.httpIntegration(),
      // Enable Express.js request tracing
      Sentry.expressIntegration(),
    ],
    
    // Performance monitoring
    tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
    
    // Filter out sensitive data
    beforeSend(event, hint) {
      // Remove sensitive headers
      if (event.request?.headers) {
        delete event.request.headers.authorization;
        delete event.request.headers.cookie;
      }
      
      // Remove sensitive data from user context
      if (event.user) {
        delete event.user.password;
        delete event.user.token;
      }
      
      return event;
    },
    
    // Ignore certain errors
    ignoreErrors: [
      // Ignore expected errors
      'Invalid credentials',
      'Unauthorized',
      'User not found',
      'Scan not found',
    ],
  });
  
  console.log('✅ Sentry error tracking initialized');
  return true;
}

/**
 * Capture an error with additional context
 * @param {Error} error - The error to capture
 * @param {Object} context - Additional context
 */
function captureError(error, context = {}) {
  if (process.env.SENTRY_DSN) {
    Sentry.captureException(error, {
      extra: context,
    });
  }
  // Always log to console as well
  console.error('Error:', error.message, context);
}

/**
 * Capture a message (non-error event)
 * @param {string} message - The message to capture
 * @param {string} level - Severity level (info, warning, error)
 * @param {Object} context - Additional context
 */
function captureMessage(message, level = 'info', context = {}) {
  if (process.env.SENTRY_DSN) {
    Sentry.captureMessage(message, {
      level,
      extra: context,
    });
  }
}

/**
 * Set user context for error tracking
 * @param {Object} user - User object with id and email
 */
function setUser(user) {
  if (process.env.SENTRY_DSN && user) {
    Sentry.setUser({
      id: user.id,
      email: user.email,
    });
  }
}

/**
 * Clear user context (on logout)
 */
function clearUser() {
  if (process.env.SENTRY_DSN) {
    Sentry.setUser(null);
  }
}

/**
 * Express error handler middleware
 * Should be added LAST after all other middleware and routes
 */
function errorHandler() {
  return Sentry.Handlers.errorHandler({
    shouldHandleError(error) {
      // Report all 500 errors
      if (error.status >= 500) return true;
      // Don't report 4xx errors (client errors)
      if (error.status >= 400 && error.status < 500) return false;
      // Report all other errors
      return true;
    },
  });
}

/**
 * Express request handler middleware
 * Should be added FIRST before other middleware
 */
function requestHandler() {
  return Sentry.Handlers.requestHandler();
}

/**
 * Express tracing handler middleware
 * Should be added after requestHandler
 */
function tracingHandler() {
  return Sentry.Handlers.tracingHandler();
}

module.exports = {
  initializeSentry,
  captureError,
  captureMessage,
  setUser,
  clearUser,
  errorHandler,
  requestHandler,
  tracingHandler,
  Sentry,
};

