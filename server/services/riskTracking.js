/**
 * Risk Score Tracking Service
 * Tracks risk scores over time for trend analysis and anti-churn
 */

const pool = require('../db/connection');

/**
 * Record risk score in history
 */
async function recordRiskScore(websiteId, scanId, riskScore, riskLevel, totalFindings) {
  await pool.query(
    `INSERT INTO risk_score_history (website_id, scan_id, risk_score, risk_level, total_findings)
     VALUES ($1, $2, $3, $4, $5)`,
    [websiteId, scanId, riskScore, riskLevel, totalFindings]
  );
}

/**
 * Get risk score history for website
 */
async function getRiskScoreHistory(websiteId, limit = 30) {
  const result = await pool.query(
    `SELECT risk_score, risk_level, total_findings, created_at
     FROM risk_score_history
     WHERE website_id = $1
     ORDER BY created_at DESC
     LIMIT $2`,
    [websiteId, limit]
  );

  return result.rows.reverse(); // Return in chronological order
}

/**
 * Get risk score trends for website
 */
async function getRiskScoreTrends(websiteId) {
  const history = await getRiskScoreHistory(websiteId, 30);
  
  if (history.length === 0) {
    return {
      current: null,
      previous: null,
      trend: 'stable',
      change: 0,
      daysSinceLastHighRisk: null,
    };
  }

  const current = history[history.length - 1];
  const previous = history.length > 1 ? history[history.length - 2] : null;

  let trend = 'stable';
  let change = 0;

  if (previous) {
    change = current.risk_score - previous.risk_score;
    if (change > 0) {
      trend = 'increasing';
    } else if (change < 0) {
      trend = 'decreasing';
    }
  }

  // Calculate days since last high-risk issue
  const highRiskResult = await pool.query(
    `SELECT created_at
     FROM risk_score_history
     WHERE website_id = $1 AND risk_level = 'high'
     ORDER BY created_at DESC
     LIMIT 1`,
    [websiteId]
  );

  let daysSinceLastHighRisk = null;
  if (highRiskResult.rows.length > 0) {
    const lastHighRiskDate = new Date(highRiskResult.rows[0].created_at);
    const now = new Date();
    daysSinceLastHighRisk = Math.floor((now - lastHighRiskDate) / (1000 * 60 * 60 * 24));
  }

  return {
    current,
    previous,
    trend,
    change,
    daysSinceLastHighRisk,
    history,
  };
}

/**
 * Compare scan data for change detection
 */
function generateBaselineHash(scanData) {
  // Simple hash of key scan data for change detection
  const hashData = {
    pages: Object.keys(scanData.pages || {}).length,
    scripts: (scanData.scripts || []).length,
    forms: (scanData.forms || []).length,
    cookies: (scanData.cookies || []).length,
    pageHashes: Object.keys(scanData.pages || {}).map(url => ({
      url,
      forms: (scanData.pages[url]?.forms || []).length,
      scripts: (scanData.pages[url]?.scripts || []).length,
    })),
  };

  return hashData;
}

/**
 * Compare two baseline hashes
 */
function compareBaselines(oldHash, newHash) {
  if (!oldHash) {
    return { changed: true, changes: ['initial_scan'] };
  }

  const changes = [];

  if (oldHash.pages !== newHash.pages) {
    changes.push('page_count_changed');
  }

  if (oldHash.scripts !== newHash.scripts) {
    changes.push('scripts_changed');
  }

  if (oldHash.forms !== newHash.forms) {
    changes.push('forms_changed');
  }

  if (oldHash.cookies !== newHash.cookies) {
    changes.push('cookies_changed');
  }

  // Compare page-level changes
  const oldPages = new Map(oldHash.pageHashes.map(p => [p.url, p]));
  const newPages = new Map(newHash.pageHashes.map(p => [p.url, p]));

  for (const [url, newPage] of newPages) {
    const oldPage = oldPages.get(url);
    if (!oldPage) {
      changes.push(`new_page: ${url}`);
    } else if (oldPage.forms !== newPage.forms || oldPage.scripts !== newPage.scripts) {
      changes.push(`page_changed: ${url}`);
    }
  }

  return {
    changed: changes.length > 0,
    changes,
  };
}

module.exports = {
  recordRiskScore,
  getRiskScoreHistory,
  getRiskScoreTrends,
  generateBaselineHash,
  compareBaselines,
};






