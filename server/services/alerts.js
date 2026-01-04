/**
 * Alerts Service
 * Handles alert creation and management
 */

const pool = require('../db/connection');
const { canReceiveAlerts } = require('./subscription');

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

module.exports = {
  createAlert,
  createRiskIncreaseAlert,
  createNewViolationAlert,
  getUnreadAlerts,
  markAlertRead,
  markAllAlertsRead,
};

