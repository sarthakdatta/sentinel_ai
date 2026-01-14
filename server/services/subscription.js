/**
 * Subscription Service
 * Helper functions for subscription management and plan limits
 */

const pool = require('../db/connection');
const { getPlan, getLimit, hasFeature } = require('./subscriptionPlans');

/**
 * Get user's subscription plan
 */
async function getUserPlan(userId) {
  const result = await pool.query(
    `SELECT plan, status, billing_interval 
     FROM subscriptions 
     WHERE user_id = $1`,
    [userId]
  );

  if (result.rows.length === 0) {
    return { plan: 'free', status: 'active', billing_interval: 'monthly' };
  }

  const { plan, status, billing_interval } = result.rows[0];
  
  // If canceled but still in period, treat as active for features
  const effectiveStatus = status === 'canceled' ? 'active' : status;
  
  return { plan, status: effectiveStatus, billing_interval };
}

/**
 * Check if user can create a scan (plan limits and quotas)
 */
async function canCreateScan(userId, websiteId = null) {
  const subscription = await getUserPlan(userId);
  const plan = subscription.plan;
  const planConfig = getPlan(plan);

  // Free plan: Check if free scan already used for this website
  if (plan === 'free') {
    if (!websiteId) {
      // Can't check without website ID, so allow (will check later)
      return { allowed: true };
    }

    const websiteResult = await pool.query(
      'SELECT free_scan_used FROM websites WHERE id = $1 AND user_id = $2',
      [websiteId, userId]
    );

    if (websiteResult.rows.length > 0 && websiteResult.rows[0].free_scan_used) {
      return {
        allowed: false,
        reason: 'free_scan_used',
        message: 'Free scan already used for this website. Please upgrade to continue scanning.',
      };
    }
  }

  // Check scan quotas (scans per month)
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;

  const quotaResult = await pool.query(
    `SELECT scans_count 
     FROM scan_quotas 
     WHERE user_id = $1 AND year = $2 AND month = $3`,
    [userId, year, month]
  );

  const currentCount = quotaResult.rows.length > 0 ? quotaResult.rows[0].scans_count : 0;
  const maxScans = planConfig.features.scansPerMonth;

  if (maxScans > 0 && currentCount >= maxScans) {
    return {
      allowed: false,
      reason: 'quota_exceeded',
      message: `You've reached your monthly scan limit (${maxScans} scans/month). Upgrade to increase your limit.`,
      current: currentCount,
      limit: maxScans,
    };
  }

  return { allowed: true, current: currentCount, limit: maxScans };
}

/**
 * Increment scan quota
 */
async function incrementScanQuota(userId, websiteId) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;

  await pool.query(
    `INSERT INTO scan_quotas (user_id, website_id, year, month, scans_count)
     VALUES ($1, $2, $3, $4, 1)
     ON CONFLICT (user_id, website_id, year, month)
     DO UPDATE SET scans_count = scan_quotas.scans_count + 1`,
    [userId, websiteId, year, month]
  );
}

/**
 * Mark free scan as used
 */
async function markFreeScanUsed(websiteId) {
  await pool.query(
    'UPDATE websites SET free_scan_used = TRUE WHERE id = $1',
    [websiteId]
  );
}

/**
 * Get max pages for user's plan
 */
async function getMaxPages(userId) {
  const subscription = await getUserPlan(userId);
  return getLimit(subscription.plan, 'maxPagesPerScan');
}

/**
 * Check if user can scan privacy
 */
async function canScanPrivacy(userId) {
  const subscription = await getUserPlan(userId);
  return hasFeature(subscription.plan, 'privacyScan');
}

/**
 * Check if user can receive alerts
 */
async function canReceiveAlerts(userId) {
  const subscription = await getUserPlan(userId);
  return hasFeature(subscription.plan, 'alerts');
}

/**
 * Check if user can export reports
 */
async function canExportReports(userId) {
  const subscription = await getUserPlan(userId);
  return hasFeature(subscription.plan, 'exports');
}

module.exports = {
  getUserPlan,
  canCreateScan,
  incrementScanQuota,
  markFreeScanUsed,
  getMaxPages,
  canScanPrivacy,
  canReceiveAlerts,
  canExportReports,
};






