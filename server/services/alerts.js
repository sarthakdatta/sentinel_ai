/**
 * Alerts Service
 * Handles alert creation and management with webhook integration
 */

const pool = require('../db/connection');
const { canReceiveAlerts } = require('./subscription');
const webhookService = require('./webhookService');

/**
 * Create alert for user
 */
async function createAlert(userId, websiteId, scanId, alertType, severity, title, description) {
  // Check if user can receive alerts
  const canReceive = await canReceiveAlerts(userId);
  if (!canReceive) {
    return null; // Don't create alerts for plans that don't support them
  }

  const result = await pool.query(
    `INSERT INTO alerts (user_id, website_id, scan_id, alert_type, severity, title, description)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id`,
    [userId, websiteId, scanId, alertType, severity, title, description]
  );

  return result.rows[0].id;
}

/**
 * Create alert for risk increase
 */
async function createRiskIncreaseAlert(userId, websiteId, scanId, previousScore, newScore, previousLevel, newLevel) {
  const severity = newLevel === 'high' ? 'high' : newLevel === 'moderate' ? 'medium' : 'low';
  
  return createAlert(
    userId,
    websiteId,
    scanId,
    'risk_increase',
    severity,
    'Risk Score Increased',
    `Your website's risk score increased from ${previousScore} (${previousLevel}) to ${newScore} (${newLevel}). Please review the scan results.`
  );
}

/**
 * Create alert for new violation
 */
async function createNewViolationAlert(userId, websiteId, scanId, violationType, count) {
  const severity = violationType === 'high' ? 'high' : violationType === 'medium' ? 'medium' : 'low';
  
  return createAlert(
    userId,
    websiteId,
    scanId,
    'new_violation',
    severity,
    'New Compliance Issues Detected',
    `${count} new ${violationType}-severity compliance issue${count > 1 ? 's' : ''} detected. Please review the scan results.`
  );
}

/**
 * Get unread alerts for user
 */
async function getUnreadAlerts(userId, limit = 50) {
  const result = await pool.query(
    `SELECT a.*, w.domain, w.url
     FROM alerts a
     JOIN websites w ON a.website_id = w.id
     WHERE a.user_id = $1 AND a.read = FALSE
     ORDER BY a.created_at DESC
     LIMIT $2`,
    [userId, limit]
  );

  return result.rows;
}

/**
 * Mark alert as read
 */
async function markAlertRead(alertId, userId) {
  await pool.query(
    'UPDATE alerts SET read = TRUE WHERE id = $1 AND user_id = $2',
    [alertId, userId]
  );
}

/**
 * Mark all alerts as read for user
 */
async function markAllAlertsRead(userId) {
  await pool.query(
    'UPDATE alerts SET read = TRUE WHERE user_id = $1 AND read = FALSE',
    [userId]
  );
}

/**
 * Dispatch webhook events for a scan
 */
async function dispatchWebhookEvents(eventType, data) {
  const { userId, teamId, website, websiteId, scanId, riskScore, riskLevel, findingsCount, previousScore } = data;
  
  try {
    const eventData = {
      website: website || 'Unknown',
      website_id: websiteId,
      scan_id: scanId,
      risk_score: riskScore || 0,
      risk_level: riskLevel || 'low',
      findings_count: findingsCount || 0,
      previous_score: previousScore,
      scan_url: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/scan/${scanId}`,
    };

    await webhookService.triggerEvent(userId, teamId || null, eventType, eventData);
  } catch (error) {
    console.error(`Failed to dispatch webhook event ${eventType}:`, error);
    // Don't throw - webhook failures shouldn't break the main flow
  }
}

/**
 * Create alert and dispatch webhook for scan complete
 */
async function notifyScanComplete(userId, websiteId, scanId, riskScore, riskLevel, findingsCount, websiteDomain, teamId = null) {
  // Create database alert
  const alertId = await createAlert(
    userId,
    websiteId,
    scanId,
    'scan_complete',
    riskLevel === 'high' ? 'high' : riskLevel === 'moderate' ? 'medium' : 'low',
    'Scan Complete',
    `Compliance scan completed with ${findingsCount} findings and risk score of ${riskScore}.`
  );

  // Dispatch webhook
  await dispatchWebhookEvents('scan_complete', {
    userId,
    teamId,
    website: websiteDomain,
    websiteId,
    scanId,
    riskScore,
    riskLevel,
    findingsCount,
  });

  return alertId;
}

/**
 * Create alert and dispatch webhook for risk increase
 */
async function notifyRiskIncrease(userId, websiteId, scanId, previousScore, newScore, previousLevel, newLevel, websiteDomain, teamId = null) {
  const alertId = await createRiskIncreaseAlert(
    userId, websiteId, scanId, previousScore, newScore, previousLevel, newLevel
  );

  // Dispatch webhook
  await dispatchWebhookEvents('risk_increase', {
    userId,
    teamId,
    website: websiteDomain,
    websiteId,
    scanId,
    riskScore: newScore,
    riskLevel: newLevel,
    previousScore,
  });

  return alertId;
}

/**
 * Create alert and dispatch webhook for new violations
 */
async function notifyNewViolations(userId, websiteId, scanId, violationType, count, websiteDomain, teamId = null) {
  const alertId = await createNewViolationAlert(
    userId, websiteId, scanId, violationType, count
  );

  // Dispatch webhook
  await dispatchWebhookEvents('new_violation', {
    userId,
    teamId,
    website: websiteDomain,
    websiteId,
    scanId,
    findingsCount: count,
    riskLevel: violationType,
  });

  return alertId;
}

/**
 * Notify risk decrease (webhook only, no persistent alert)
 */
async function notifyRiskDecrease(userId, websiteId, scanId, previousScore, newScore, websiteDomain, teamId = null) {
  await dispatchWebhookEvents('risk_decrease', {
    userId,
    teamId,
    website: websiteDomain,
    websiteId,
    scanId,
    riskScore: newScore,
    previousScore,
    riskLevel: 'low',
  });
}

module.exports = {
  createAlert,
  createRiskIncreaseAlert,
  createNewViolationAlert,
  getUnreadAlerts,
  markAlertRead,
  markAllAlertsRead,
  dispatchWebhookEvents,
  notifyScanComplete,
  notifyRiskIncrease,
  notifyNewViolations,
  notifyRiskDecrease,
};


