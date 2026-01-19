/**
 * Email Event Service
 * 
 * Event-driven email system for product-triggered notifications.
 * Handles confirmation emails and scan-quota urgency emails.
 * 
 * Design principles:
 * - Idempotent: Same event won't trigger duplicate emails
 * - Scalable: Works with background job processing
 * - Extensible: Easy to add new email triggers (risk alerts, etc.)
 */

const pool = require('../db/connection');
const emailService = require('./emailService');
const { getPlan, getLimit } = require('./subscriptionPlans');
const logger = require('../lib/logger');

// Email type constants
const EMAIL_TYPES = {
  WELCOME_CONFIRMATION: 'welcome_confirmation',
  SCAN_QUOTA_2_REMAINING: 'scan_quota_2_remaining',
  SCAN_QUOTA_1_REMAINING: 'scan_quota_1_remaining',
  SCAN_QUOTA_5_DAY_REMINDER: 'scan_quota_5_day_reminder',
  SCAN_QUOTA_24_HOUR_REMINDER: 'scan_quota_24_hour_reminder',
};

// Minimum hours between any quota-related emails
const MIN_HOURS_BETWEEN_QUOTA_EMAILS = 48;

/**
 * Get current billing cycle string (e.g., '2026-01')
 */
function getCurrentBillingCycle(periodEnd = null) {
  const date = periodEnd ? new Date(periodEnd) : new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * Check if an email of this type has already been sent this billing cycle
 */
async function hasEmailBeenSent(userId, emailType, billingCycle) {
  const result = await pool.query(
    `SELECT id FROM email_events 
     WHERE user_id = $1 AND email_type = $2 AND billing_cycle = $3
     LIMIT 1`,
    [userId, emailType, billingCycle]
  );
  return result.rows.length > 0;
}

/**
 * Check the last email sent to a user within a time window
 */
async function getLastQuotaEmailTime(userId) {
  const result = await pool.query(
    `SELECT sent_at FROM email_events 
     WHERE user_id = $1 
       AND email_type LIKE 'scan_quota_%'
     ORDER BY sent_at DESC
     LIMIT 1`,
    [userId]
  );
  return result.rows.length > 0 ? new Date(result.rows[0].sent_at) : null;
}

/**
 * Check if enough time has passed since last quota email (48 hours)
 */
async function canSendQuotaEmail(userId) {
  const lastEmail = await getLastQuotaEmailTime(userId);
  if (!lastEmail) return true;
  
  const hoursSinceLastEmail = (Date.now() - lastEmail.getTime()) / (1000 * 60 * 60);
  return hoursSinceLastEmail >= MIN_HOURS_BETWEEN_QUOTA_EMAILS;
}

/**
 * Log an email event to the database
 */
async function logEmailEvent(userId, emailType, options = {}) {
  const {
    billingCycle = null,
    websiteId = null,
    scanId = null,
    metadata = {},
    messageId = null,
    status = 'sent',
  } = options;

  const result = await pool.query(
    `INSERT INTO email_events (user_id, email_type, billing_cycle, website_id, scan_id, metadata, message_id, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [userId, emailType, billingCycle, websiteId, scanId, JSON.stringify(metadata), messageId, status]
  );
  
  return result.rows[0];
}

/**
 * Get user's scan usage data for the current month
 */
async function getUserScanUsage(userId) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;

  // Get subscription info
  const subResult = await pool.query(
    `SELECT s.plan, s.status, s.billing_interval, s.current_period_end, s.current_period_start
     FROM subscriptions s
     WHERE s.user_id = $1`,
    [userId]
  );

  const subscription = subResult.rows[0] || { plan: 'free', status: 'active' };
  const planConfig = getPlan(subscription.plan);
  const scansLimit = planConfig.features.scansPerMonth;

  // Free plan users don't get quota emails
  if (subscription.plan === 'free') {
    return { eligible: false, reason: 'free_plan' };
  }

  // Get current scan count
  const quotaResult = await pool.query(
    `SELECT COALESCE(SUM(scans_count), 0) as total_scans
     FROM scan_quotas
     WHERE user_id = $1 AND year = $2 AND month = $3`,
    [userId, year, month]
  );

  const scansUsed = parseInt(quotaResult.rows[0]?.total_scans || 0, 10);
  const scansRemaining = Math.max(0, scansLimit - scansUsed);

  // Calculate billing cycle reset date
  let resetDate;
  if (subscription.current_period_end) {
    resetDate = new Date(subscription.current_period_end);
  } else {
    // Default to end of current month
    resetDate = new Date(year, month, 0, 23, 59, 59);
  }

  const billingCycle = getCurrentBillingCycle(resetDate);
  const daysUntilReset = Math.ceil((resetDate - now) / (1000 * 60 * 60 * 24));

  return {
    eligible: true,
    plan: subscription.plan,
    scansUsed,
    scansLimit,
    scansRemaining,
    resetDate,
    billingCycle,
    daysUntilReset,
  };
}

/**
 * Get user info for email personalization
 */
async function getUserInfo(userId) {
  const result = await pool.query(
    `SELECT u.id, u.email, u.name, u.company_location
     FROM users u
     WHERE u.id = $1`,
    [userId]
  );
  return result.rows[0];
}

/**
 * Get user's latest scan for context
 */
async function getLatestScan(userId) {
  const result = await pool.query(
    `SELECT s.id, s.status, s.risk_score, s.risk_level, s.completed_at, w.url, w.domain
     FROM scans s
     JOIN websites w ON s.website_id = w.id
     WHERE s.user_id = $1 AND s.status = 'completed'
     ORDER BY s.completed_at DESC
     LIMIT 1`,
    [userId]
  );
  return result.rows[0] || null;
}

/**
 * Get user's websites for email suggestions
 */
async function getUserWebsites(userId, limit = 3) {
  const result = await pool.query(
    `SELECT w.id, w.url, w.domain,
            (SELECT risk_score FROM scans WHERE website_id = w.id ORDER BY completed_at DESC LIMIT 1) as last_risk_score
     FROM websites w
     WHERE w.user_id = $1
     ORDER BY w.created_at DESC
     LIMIT $2`,
    [userId, limit]
  );
  return result.rows;
}

// ============================================================================
// EMAIL TRIGGER: Welcome/Confirmation Email
// ============================================================================

/**
 * Trigger welcome confirmation email on signup
 * 
 * @param {string} userId - User ID
 * @param {object} options - Additional options
 * @returns {Promise<object>} - Result of email send
 */
async function triggerWelcomeEmail(userId, options = {}) {
  const { hasPriorScan = false, latestScanId = null } = options;

  try {
    const user = await getUserInfo(userId);
    if (!user) {
      logger.warn(`Cannot send welcome email: user ${userId} not found`);
      return { success: false, reason: 'user_not_found' };
    }

    // Check if already sent (idempotency)
    const alreadySent = await hasEmailBeenSent(userId, EMAIL_TYPES.WELCOME_CONFIRMATION, null);
    if (alreadySent) {
      logger.info(`Welcome email already sent to user ${userId}`);
      return { success: false, reason: 'already_sent' };
    }

    // Get latest scan if user has one
    let latestScan = null;
    if (hasPriorScan || latestScanId) {
      latestScan = await getLatestScan(userId);
    }

    // Send the email
    const result = await emailService.sendWelcomeConfirmationEmail(
      user.email,
      user.name,
      {
        hasPriorScan: !!latestScan,
        latestScan,
      }
    );

    // Log the event
    await logEmailEvent(userId, EMAIL_TYPES.WELCOME_CONFIRMATION, {
      metadata: {
        hasPriorScan: !!latestScan,
        latestScanId: latestScan?.id,
      },
      messageId: result.messageId,
      status: result.success ? 'sent' : 'failed',
    });

    logger.info(`Welcome email sent to user ${userId}: ${result.success}`);
    return result;

  } catch (error) {
    logger.error(`Failed to send welcome email to user ${userId}:`, error);
    
    // Log the failure
    await logEmailEvent(userId, EMAIL_TYPES.WELCOME_CONFIRMATION, {
      status: 'failed',
      metadata: { error: error.message },
    }).catch(() => {}); // Don't throw on log failure

    return { success: false, reason: 'error', error: error.message };
  }
}

// ============================================================================
// EMAIL TRIGGER: Scan Quota Urgency Emails
// ============================================================================

/**
 * Evaluate and trigger quota-based emails for a user
 * Called after each scan completion or during daily background job
 * 
 * @param {string} userId - User ID
 * @returns {Promise<object>} - Result with triggered email info
 */
async function evaluateQuotaEmails(userId) {
  try {
    const usage = await getUserScanUsage(userId);
    
    // Skip if not eligible (free plan)
    if (!usage.eligible) {
      return { triggered: false, reason: usage.reason };
    }

    // Skip if no scans remaining (don't nag about empty quota)
    if (usage.scansRemaining === 0) {
      return { triggered: false, reason: 'no_scans_remaining' };
    }

    // Check 48-hour cooldown between quota emails
    const canSend = await canSendQuotaEmail(userId);
    if (!canSend) {
      return { triggered: false, reason: 'cooldown_active' };
    }

    const user = await getUserInfo(userId);
    if (!user) {
      return { triggered: false, reason: 'user_not_found' };
    }

    const websites = await getUserWebsites(userId);
    const { scansRemaining, scansLimit, resetDate, billingCycle, daysUntilReset } = usage;

    // Priority order for email triggers (only one per evaluation)
    let emailType = null;
    let shouldSend = false;

    // A. 2 scans remaining
    if (scansRemaining === 2) {
      emailType = EMAIL_TYPES.SCAN_QUOTA_2_REMAINING;
      shouldSend = !(await hasEmailBeenSent(userId, emailType, billingCycle));
    }
    // B. 1 scan remaining (higher urgency)
    else if (scansRemaining === 1) {
      emailType = EMAIL_TYPES.SCAN_QUOTA_1_REMAINING;
      shouldSend = !(await hasEmailBeenSent(userId, emailType, billingCycle));
    }
    // C. 5 days before reset with unused scans
    else if (daysUntilReset <= 5 && daysUntilReset > 1 && scansRemaining > 0) {
      emailType = EMAIL_TYPES.SCAN_QUOTA_5_DAY_REMINDER;
      shouldSend = !(await hasEmailBeenSent(userId, emailType, billingCycle));
    }
    // D. 24 hours before reset with unused scans
    else if (daysUntilReset <= 1 && scansRemaining > 0) {
      emailType = EMAIL_TYPES.SCAN_QUOTA_24_HOUR_REMINDER;
      shouldSend = !(await hasEmailBeenSent(userId, emailType, billingCycle));
    }

    if (!shouldSend || !emailType) {
      return { triggered: false, reason: 'no_trigger_matched' };
    }

    // Send the appropriate email
    const result = await emailService.sendQuotaUrgencyEmail(
      user.email,
      user.name,
      {
        emailType,
        scansRemaining,
        scansLimit,
        scansUsed: scansLimit - scansRemaining,
        resetDate,
        daysUntilReset,
        websites,
        plan: usage.plan,
      }
    );

    // Log the event
    await logEmailEvent(userId, emailType, {
      billingCycle,
      metadata: {
        scansRemaining,
        scansLimit,
        resetDate: resetDate.toISOString(),
        daysUntilReset,
        websiteCount: websites.length,
      },
      messageId: result.messageId,
      status: result.success ? 'sent' : 'failed',
    });

    logger.info(`Quota email (${emailType}) sent to user ${userId}: ${result.success}`);

    return {
      triggered: true,
      emailType,
      success: result.success,
      messageId: result.messageId,
    };

  } catch (error) {
    logger.error(`Failed to evaluate quota emails for user ${userId}:`, error);
    return { triggered: false, reason: 'error', error: error.message };
  }
}

// ============================================================================
// BACKGROUND JOB: Process All Users
// ============================================================================

/**
 * Process email triggers for all eligible users
 * Called by background cron job
 * 
 * @returns {Promise<object>} - Summary of processed users
 */
async function processAllUserEmails() {
  const startTime = Date.now();
  const results = {
    processed: 0,
    triggered: 0,
    skipped: 0,
    errors: 0,
  };

  try {
    // Get all paid users (non-free plans) with active subscriptions
    const usersResult = await pool.query(
      `SELECT DISTINCT u.id
       FROM users u
       JOIN subscriptions s ON u.id = s.user_id
       WHERE s.plan != 'free' 
         AND s.status IN ('active', 'trialing')
       ORDER BY u.created_at`
    );

    logger.info(`Processing email triggers for ${usersResult.rows.length} paid users`);

    for (const user of usersResult.rows) {
      try {
        const result = await evaluateQuotaEmails(user.id);
        results.processed++;
        
        if (result.triggered) {
          results.triggered++;
        } else {
          results.skipped++;
        }
      } catch (error) {
        logger.error(`Error processing user ${user.id}:`, error);
        results.errors++;
      }
    }

    const duration = Date.now() - startTime;
    logger.info(`Email processing complete: ${JSON.stringify(results)}, duration: ${duration}ms`);

    return { ...results, duration };

  } catch (error) {
    logger.error('Fatal error in processAllUserEmails:', error);
    throw error;
  }
}

/**
 * Get email event history for a user (for debugging/support)
 */
async function getUserEmailHistory(userId, limit = 20) {
  const result = await pool.query(
    `SELECT * FROM email_events
     WHERE user_id = $1
     ORDER BY sent_at DESC
     LIMIT $2`,
    [userId, limit]
  );
  return result.rows;
}

/**
 * Get aggregate email statistics
 */
async function getEmailStats(days = 30) {
  const result = await pool.query(
    `SELECT 
       email_type,
       COUNT(*) as total_sent,
       COUNT(CASE WHEN status = 'sent' THEN 1 END) as successful,
       COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed
     FROM email_events
     WHERE sent_at >= NOW() - INTERVAL '${days} days'
     GROUP BY email_type
     ORDER BY total_sent DESC`
  );
  return result.rows;
}

module.exports = {
  // Email types
  EMAIL_TYPES,
  
  // Trigger functions
  triggerWelcomeEmail,
  evaluateQuotaEmails,
  
  // Background processing
  processAllUserEmails,
  
  // Utilities
  getUserScanUsage,
  getUserEmailHistory,
  getEmailStats,
  getCurrentBillingCycle,
  hasEmailBeenSent,
  canSendQuotaEmail,
  logEmailEvent,
};

