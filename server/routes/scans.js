const express = require('express');
const pool = require('../db/connection');
const { authenticateToken } = require('../middleware/auth');
const WebsiteScanner = require('../services/scanner');
const jurisdictionService = require('../services/jurisdiction');
const ruleEngine = require('../services/ruleEngine');
const riskScorer = require('../services/riskScorer');
const subscriptionService = require('../services/subscription');
const alertsService = require('../services/alerts');
const riskTracking = require('../services/riskTracking');
const emailService = require('../services/emailService');
const { addScanJob, getJobStatus, getQueueStats } = require('../services/scanQueue');
const { validateCreateScan, validateUuidParam } = require('../middleware/validation');

const router = express.Router();

// Check if we should use the queue (based on env var or Redis availability)
const USE_QUEUE = process.env.USE_SCAN_QUEUE === 'true';

// Create a new scan
router.post('/', authenticateToken, validateCreateScan, async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { url, company_location } = req.body;

    // URL already validated by middleware, normalize it
    const websiteUrl = new URL(url.startsWith('http') ? url : `https://${url}`);

    const domain = websiteUrl.hostname;
    const userCompanyLocation = company_location || req.user.company_location;

    await client.query('BEGIN');

    // Check or create website
    let websiteResult = await client.query(
      'SELECT id, free_scan_used FROM websites WHERE user_id = $1 AND domain = $2',
      [req.user.id, domain]
    );

    let websiteId;
    let freeScanUsed = false;
    if (websiteResult.rows.length === 0) {
      const newWebsite = await client.query(
        'INSERT INTO websites (user_id, url, domain, company_location) VALUES ($1, $2, $3, $4) RETURNING id',
        [req.user.id, websiteUrl.href, domain, userCompanyLocation]
      );
      websiteId = newWebsite.rows[0].id;
      freeScanUsed = false;
    } else {
      websiteId = websiteResult.rows[0].id;
      freeScanUsed = websiteResult.rows[0].free_scan_used || false;
    }

    // Check subscription limits and quotas
    const canScan = await subscriptionService.canCreateScan(req.user.id, websiteId);
    if (!canScan.allowed) {
      await client.query('ROLLBACK');
      return res.status(403).json({ 
        error: canScan.message || 'Scan limit reached',
        reason: canScan.reason,
        limit: canScan.limit,
        current: canScan.current,
      });
    }

    // Get max pages for user's plan
    const maxPages = await subscriptionService.getMaxPages(req.user.id);

    // Check if this is a trial/onboarding scan
    // Trial scan if: user has no paid subscription AND no completed scans
    const userSub = await subscriptionService.getUserPlan(req.user.id);
    const existingScans = await client.query(
      'SELECT COUNT(*) as count FROM scans WHERE user_id = $1 AND status = $2',
      [req.user.id, 'completed']
    );
    const hasCompletedScans = parseInt(existingScans.rows[0].count) > 0;
    const isTrialScan = userSub.plan === 'free' && !hasCompletedScans;

    // Create scan record
    const scanResult = await client.query(
      `INSERT INTO scans (website_id, user_id, status, started_at, is_trial_scan) 
       VALUES ($1, $2, 'pending', CURRENT_TIMESTAMP, $3) 
       RETURNING id`,
      [websiteId, req.user.id, isTrialScan]
    );

    const scanId = scanResult.rows[0].id;

    // Mark free scan as used if applicable
    const subscription = await subscriptionService.getUserPlan(req.user.id);
    if (subscription.plan === 'free' && !freeScanUsed) {
      await client.query(
        'UPDATE websites SET free_scan_used = TRUE WHERE id = $1',
        [websiteId]
      );
    }

    // Update user trial scan state if this is a trial scan
    if (isTrialScan) {
      await client.query(
        `UPDATE users 
         SET trial_scan_state = 'trial_scan_active',
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1`,
        [req.user.id]
      );
    }

    // Increment scan quota (using same client/transaction)
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    await client.query(
      `INSERT INTO scan_quotas (user_id, website_id, year, month, scans_count)
       VALUES ($1, $2, $3, $4, 1)
       ON CONFLICT (user_id, website_id, year, month)
       DO UPDATE SET scans_count = scan_quotas.scans_count + 1`,
      [req.user.id, websiteId, year, month]
    );

    await client.query('COMMIT');

    // Start scan - either via queue or directly
    if (USE_QUEUE) {
      // Add to queue for background processing
      await addScanJob({
        scanId,
        url: websiteUrl.href,
        companyLocation: userCompanyLocation,
        maxPages,
        userId: req.user.id,
      });
      
      console.log(`📤 Scan ${scanId} added to queue`);
    } else {
      // Process synchronously (for development or when queue is disabled)
      processScan(scanId, websiteUrl.href, userCompanyLocation, maxPages).catch(error => {
        console.error('Scan error:', error);
      });
    }

    res.status(201).json({
      scan: {
        id: scanId,
        status: 'pending',
        url: websiteUrl.href,
        queued: USE_QUEUE,
      },
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Create scan error:', error);
    res.status(500).json({ error: 'Failed to create scan' });
  } finally {
    client.release();
  }
});

// Get scan status and results
router.get('/:id', authenticateToken, validateUuidParam('id'), async (req, res) => {
  try {
    const { id } = req.params;

    const scanResult = await pool.query(
      `SELECT s.*, w.url, w.domain, w.company_location
       FROM scans s
       JOIN websites w ON s.website_id = w.id
       WHERE s.id = $1 AND s.user_id = $2`,
      [id, req.user.id]
    );

    if (scanResult.rows.length === 0) {
      return res.status(404).json({ error: 'Scan not found' });
    }

    const scan = scanResult.rows[0];

    // If using queue and scan is pending/running, get queue status
    let queueStatus = null;
    if (USE_QUEUE && (scan.status === 'pending' || scan.status === 'running')) {
      queueStatus = await getJobStatus(id);
    }

    // Get findings with page URLs
    const findingsResult = await pool.query(
      `SELECT f.*, r.code as rule_code, r.requirement_description, l.code as law_code, l.name as law_name
       FROM findings f
       JOIN rules r ON f.rule_id = r.id
       JOIN laws l ON f.law_id = l.id
       WHERE f.scan_id = $1
       ORDER BY 
         CASE f.severity WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END,
         f.page_url,
         f.created_at DESC`,
      [id]
    );

    // Get applicable laws from findings (laws that have findings)
    const lawsResult = await pool.query(
      `SELECT DISTINCT l.*
       FROM findings f
       JOIN laws l ON f.law_id = l.id
       WHERE f.scan_id = $1`,
      [id]
    );

    // Parse applicable_laws from scan record (all laws that were checked, even if no findings)
    let applicableLawsCodes = [];
    if (scan.applicable_laws) {
      try {
        applicableLawsCodes = typeof scan.applicable_laws === 'string' 
          ? JSON.parse(scan.applicable_laws) 
          : scan.applicable_laws;
      } catch (e) {
        console.error('Error parsing applicable_laws:', e);
      }
    }

    // Get full law details for all applicable laws (not just ones with findings)
    let allApplicableLaws = [];
    if (applicableLawsCodes.length > 0) {
      const allLawsResult = await pool.query(
        `SELECT * FROM laws WHERE code = ANY($1)`,
        [applicableLawsCodes]
      );
      allApplicableLaws = allLawsResult.rows;
    } else {
      // Fallback to laws from findings if applicable_laws not stored
      allApplicableLaws = lawsResult.rows;
    }

    // Extract pages_scanned from scan_data if available
    let pagesScanned = 1; // Default fallback
    if (scan.scan_data) {
      try {
        const scanData = typeof scan.scan_data === 'string' ? JSON.parse(scan.scan_data) : scan.scan_data;
        if (scanData.pages && typeof scanData.pages === 'object') {
          pagesScanned = Object.keys(scanData.pages).length;
        } else if (scanData.crawlStats && scanData.crawlStats.pagesScanned) {
          pagesScanned = scanData.crawlStats.pagesScanned;
        }
      } catch (e) {
        console.error('Error parsing scan_data for pages_scanned:', e);
      }
    }

    res.json({
      scan: {
        ...scan,
        findings: findingsResult.rows,
        applicable_laws: allApplicableLaws,
        pages_scanned: pagesScanned,
        queue_status: queueStatus,
      },
    });
  } catch (error) {
    console.error('Get scan error:', error);
    res.status(500).json({ error: 'Failed to get scan' });
  }
});

// List user's scans
router.get('/', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT s.id, s.status, s.risk_score, s.risk_level, s.created_at, s.completed_at, w.url, w.domain
       FROM scans s
       JOIN websites w ON s.website_id = w.id
       WHERE s.user_id = $1
       ORDER BY s.created_at DESC
       LIMIT 50`,
      [req.user.id]
    );

    res.json({ scans: result.rows });
  } catch (error) {
    console.error('List scans error:', error);
    res.status(500).json({ error: 'Failed to list scans' });
  }
});

// Get queue statistics (admin endpoint)
router.get('/admin/queue-stats', authenticateToken, async (req, res) => {
  try {
    // Check if user is admin (you might want to add proper role checking)
    if (!USE_QUEUE) {
      return res.json({ enabled: false, message: 'Queue is not enabled' });
    }
    
    const stats = await getQueueStats();
    res.json({ enabled: true, stats });
  } catch (error) {
    console.error('Get queue stats error:', error);
    res.status(500).json({ error: 'Failed to get queue stats' });
  }
});

// Retry a failed scan
router.post('/:id/retry', authenticateToken, validateUuidParam('id'), async (req, res) => {
  try {
    const { id } = req.params;

    // Verify scan belongs to user
    const scanResult = await pool.query(
      `SELECT s.*, w.url, w.company_location
       FROM scans s
       JOIN websites w ON s.website_id = w.id
       WHERE s.id = $1 AND s.user_id = $2`,
      [id, req.user.id]
    );

    if (scanResult.rows.length === 0) {
      return res.status(404).json({ error: 'Scan not found' });
    }

    const scan = scanResult.rows[0];

    if (scan.status !== 'failed') {
      return res.status(400).json({ error: 'Can only retry failed scans' });
    }

    // Reset scan status
    await pool.query(
      `UPDATE scans SET status = 'pending', started_at = CURRENT_TIMESTAMP, completed_at = NULL WHERE id = $1`,
      [id]
    );

    // Delete old findings
    await pool.query('DELETE FROM findings WHERE scan_id = $1', [id]);

    // Get max pages for user's plan
    const maxPages = await subscriptionService.getMaxPages(req.user.id);

    if (USE_QUEUE) {
      await addScanJob({
        scanId: id,
        url: scan.url,
        companyLocation: scan.company_location,
        maxPages,
        userId: req.user.id,
      });
    } else {
      processScan(id, scan.url, scan.company_location, maxPages).catch(error => {
        console.error('Retry scan error:', error);
      });
    }

    res.json({ message: 'Scan retry started', scan: { id, status: 'pending' } });
  } catch (error) {
    console.error('Retry scan error:', error);
    res.status(500).json({ error: 'Failed to retry scan' });
  }
});

// Process scan (async function - used when queue is disabled)
async function processScan(scanId, url, companyLocation, maxPages = 500) {
  const client = await pool.connect();
  const scanner = new WebsiteScanner();

  try {
    await client.query('UPDATE scans SET status = $1 WHERE id = $2', ['running', scanId]);

    // Get website and user info
    const scanInfo = await client.query(
      `SELECT s.website_id, s.user_id, w.baseline_scan_id, w.baseline_hash
       FROM scans s
       JOIN websites w ON s.website_id = w.id
       WHERE s.id = $1`,
      [scanId]
    );

    if (scanInfo.rows.length === 0) {
      throw new Error('Scan not found');
    }

    const { website_id, user_id, baseline_scan_id, baseline_hash } = scanInfo.rows[0];

    // Step 1: Crawl website (with plan limits)
    const scanData = await scanner.crawl(url, { maxPages });

    // Step 2: Determine jurisdictions
    const jurisdictionResult = await jurisdictionService.determineJurisdictions(scanData, companyLocation);
    const applicableLaws = await jurisdictionService.getApplicableLaws(jurisdictionResult.jurisdictions);

    // Step 3: Evaluate rules (filter by plan if needed)
    const subscription = await subscriptionService.getUserPlan(user_id);
    let findings = await ruleEngine.evaluateRules(scanData, applicableLaws);
    
    // Free and Basic plans: ADA only, filter out privacy findings
    if (subscription.plan === 'free' || subscription.plan === 'basic') {
      findings = findings.filter(f => f.finding_type === 'accessibility');
    }

    // Step 4: Calculate risk score
    const riskScore = riskScorer.calculateRiskScore(findings);
    const riskLevel = riskScorer.getRiskLevel(riskScore);

    await client.query('BEGIN');

    // Generate baseline hash for change detection
    const newBaselineHash = riskTracking.generateBaselineHash(scanData);
    const hashComparison = riskTracking.compareBaselines(baseline_hash, newBaselineHash);

    // Update scan
    await client.query(
      `UPDATE scans 
       SET status = $1, risk_score = $2, risk_level = $3, 
           applicable_laws = $4, scan_data = $5, completed_at = CURRENT_TIMESTAMP
       WHERE id = $6`,
      [
        'completed',
        riskScore,
        riskLevel,
        JSON.stringify(applicableLaws.map(l => l.code)),
        JSON.stringify(scanData),
        scanId,
      ]
    );

    // Save findings (now can be array of findings)
    const allFindings = Array.isArray(findings) ? findings : [findings];
    for (const finding of allFindings) {
      if (!finding) continue;
      await client.query(
        `INSERT INTO findings (scan_id, rule_id, law_id, severity, finding_type, description, evidence, remediation, page_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          scanId,
          finding.rule_id,
          finding.law_id,
          finding.severity,
          finding.finding_type,
          finding.description,
          JSON.stringify(finding.evidence || {}),
          finding.remediation,
          finding.page_url || null,
        ]
      );
    }

    // Update website with jurisdictions and baseline
    await client.query(
      `UPDATE websites 
       SET applicable_jurisdictions = $1,
           baseline_hash = $2,
           baseline_scan_id = CASE WHEN baseline_scan_id IS NULL THEN $3 ELSE baseline_scan_id END
       WHERE id = $4`,
      [
        JSON.stringify(jurisdictionResult.jurisdictions),
        JSON.stringify(newBaselineHash),
        scanId,
        website_id,
      ]
    );

    // Record risk score in history
    await riskTracking.recordRiskScore(website_id, scanId, riskScore, riskLevel, findings.length);

    // Get previous risk score for comparison
    const previousScan = baseline_scan_id ? await client.query(
      'SELECT risk_score, risk_level FROM scans WHERE id = $1',
      [baseline_scan_id]
    ) : { rows: [] };

    // Create alerts if risk increased or new violations
    if (previousScan.rows.length > 0) {
      const prevScore = previousScan.rows[0].risk_score;
      const prevLevel = previousScan.rows[0].risk_level;

      if (riskScore > prevScore) {
        await alertsService.createRiskIncreaseAlert(
          user_id,
          website_id,
          scanId,
          prevScore,
          riskScore,
          prevLevel,
          riskLevel
        );
      }

      // Check for new violations
      const newHighSeverity = findings.filter(f => f.severity === 'high').length;
      const prevHighSeverity = await client.query(
        `SELECT COUNT(*) as count FROM findings WHERE scan_id = $1 AND severity = 'high'`,
        [baseline_scan_id]
      );
      const prevHighCount = prevHighSeverity.rows[0]?.count || 0;

      if (newHighSeverity > prevHighCount) {
        await alertsService.createNewViolationAlert(
          user_id,
          website_id,
          scanId,
          'high',
          newHighSeverity - prevHighCount
        );
      }
    }

    await client.query('COMMIT');

    // Check if this is a trial scan and send email (respect automated_scan_reports preference)
    const trialScanCheck = await pool.query(
      `SELECT s.is_trial_scan, s.is_automated, s.user_id, u.email, sub.plan,
              COALESCE(p.automated_scan_reports, TRUE) as automated_scan_reports
       FROM scans s
       JOIN users u ON s.user_id = u.id
       LEFT JOIN subscriptions sub ON u.id = sub.user_id
       LEFT JOIN user_email_preferences p ON u.id = p.user_id
       WHERE s.id = $1`,
      [scanId]
    );
    
    if (trialScanCheck.rows.length > 0) {
      const userId = trialScanCheck.rows[0].user_id;
      const userEmail = trialScanCheck.rows[0].email;
      const userPlan = trialScanCheck.rows[0].plan || 'free';
      const isTrialScan = trialScanCheck.rows[0].is_trial_scan;
      const isAutomated = trialScanCheck.rows[0].is_automated;
      const reportsEnabled = trialScanCheck.rows[0].automated_scan_reports !== false;
      
      if (isTrialScan) {
        // Update user state for trial scan
        await pool.query(
          `UPDATE users 
           SET trial_scan_state = 'trial_scan_viewed',
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $1`,
          [userId]
        );
        
        // Send trial scan email (don't block on this)
        emailService.sendTrialScanEmail(scanId, userId).catch(error => {
          console.error('Failed to send trial scan email:', error);
        });
      } else if (['basic', 'pro', 'agency', 'enterprise'].includes(userPlan) && reportsEnabled) {
        if (isAutomated) {
          emailService.sendAutomatedScanReportEmail(scanId, userId).catch(error => {
            console.error('Failed to send automated scan report email:', error);
          });
        } else {
          console.log(`📧 Sending scan report to ${userEmail} (plan: ${userPlan})`);
          emailService.sendReportEmail(scanId, userId, userEmail).catch(error => {
            console.error('Failed to send scan report email:', error);
          });
        }
      }
    }

    console.log(`✅ Scan ${scanId} completed: ${findings.length} findings, risk score: ${riskScore}, changed: ${hashComparison.changed}`);
  } catch (error) {
    await client.query('ROLLBACK');
    console.error(`❌ Scan ${scanId} failed:`, error);
    
    await client.query(
      'UPDATE scans SET status = $1, completed_at = CURRENT_TIMESTAMP WHERE id = $2',
      ['failed', scanId]
    );
  } finally {
    scanner.close();
    client.release();
  }
}

module.exports = router;
