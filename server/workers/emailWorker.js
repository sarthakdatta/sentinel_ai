/**
 * Email Worker Process
 * 
 * Background job that processes email triggers:
 * - Daily quota reminder emails
 * - 5-day and 24-hour pre-reset notifications
 * 
 * Run as: node server/workers/emailWorker.js
 * 
 * In production, this should run on a schedule (cron) or as a separate worker process.
 */

const cron = require('node-cron');
const pool = require('../db/connection');
const emailEventService = require('../services/emailEventService');
const logger = require('../lib/logger');

// Track active cron jobs
const activeJobs = new Map();

/**
 * Process email triggers for all users
 * This is the main job that runs daily
 */
async function runDailyEmailJob() {
  const startTime = Date.now();
  logger.info('📧 Starting daily email processing job');

  try {
    const results = await emailEventService.processAllUserEmails();
    
    const duration = Date.now() - startTime;
    logger.info(`📧 Daily email job complete: ${results.processed} users processed, ${results.triggered} emails sent, ${results.errors} errors. Duration: ${duration}ms`);
    
    return results;
  } catch (error) {
    logger.error('📧 Daily email job failed:', error);
    throw error;
  }
}

/**
 * Start the email scheduler
 * Called when the worker process starts
 */
function startEmailScheduler() {
  logger.info('📧 Starting email worker scheduler');

  // Run daily at 9 AM UTC (adjust timezone as needed)
  // This catches users before their workday starts
  const dailyJob = cron.schedule('0 9 * * *', async () => {
    logger.info('⏰ Triggered: Daily email job (9 AM UTC)');
    await runDailyEmailJob();
  }, {
    scheduled: true,
    timezone: 'UTC',
  });
  activeJobs.set('daily-9am', dailyJob);

  // Run again at 5 PM UTC to catch afternoon users
  // and send 24-hour reminders for next-day resets
  const afternoonJob = cron.schedule('0 17 * * *', async () => {
    logger.info('⏰ Triggered: Afternoon email job (5 PM UTC)');
    await runDailyEmailJob();
  }, {
    scheduled: true,
    timezone: 'UTC',
  });
  activeJobs.set('daily-5pm', afternoonJob);

  logger.info('📧 Email scheduler started - running at 9 AM and 5 PM UTC daily');
  
  // Run immediately on startup to catch any pending emails
  logger.info('📧 Running initial email check on startup...');
  runDailyEmailJob().catch(err => {
    logger.error('Initial email check failed:', err);
  });
}

/**
 * Stop the email scheduler
 */
function stopEmailScheduler() {
  logger.info('📧 Stopping email scheduler');
  for (const [name, job] of activeJobs) {
    job.stop();
    logger.info(`Stopped email cron job: ${name}`);
  }
  activeJobs.clear();
}

/**
 * Process a single user's emails (for manual triggering or testing)
 */
async function processUserEmails(userId) {
  logger.info(`📧 Processing emails for user ${userId}`);
  
  try {
    const result = await emailEventService.evaluateQuotaEmails(userId);
    logger.info(`📧 User ${userId} result:`, result);
    return result;
  } catch (error) {
    logger.error(`📧 Failed to process user ${userId}:`, error);
    throw error;
  }
}

/**
 * Get email processing stats
 */
async function getStats() {
  return emailEventService.getEmailStats(30);
}

// ============================================================================
// CLI Mode: Run as standalone worker
// ============================================================================

if (require.main === module) {
  // Running as standalone process
  logger.info('📧 Email Worker starting in standalone mode');
  
  // Handle graceful shutdown
  process.on('SIGTERM', async () => {
    logger.info('📛 SIGTERM received, shutting down email worker...');
    stopEmailScheduler();
    await pool.end();
    process.exit(0);
  });

  process.on('SIGINT', async () => {
    logger.info('📛 SIGINT received, shutting down email worker...');
    stopEmailScheduler();
    await pool.end();
    process.exit(0);
  });

  // Start the scheduler
  startEmailScheduler();

  // Health check logging
  setInterval(() => {
    logger.info(`📧 Email worker health check - Active jobs: ${activeJobs.size}`);
  }, 60000 * 30); // Every 30 minutes

  logger.info('📧 Email Worker is running. Press Ctrl+C to stop.');
}

module.exports = {
  startEmailScheduler,
  stopEmailScheduler,
  runDailyEmailJob,
  processUserEmails,
  getStats,
};

