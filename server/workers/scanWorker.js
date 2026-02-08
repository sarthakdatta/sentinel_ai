/**
 * Scan Worker Process
 * 
 * This worker processes scan jobs from the Bull queue.
 * Run this as a separate process for production:
 *   node server/workers/scanWorker.js
 */

const { scanQueue } = require('../services/scanQueue');
const pool = require('../db/connection');
const WebsiteScanner = require('../services/scanner');
const jurisdictionService = require('../services/jurisdiction');
const ruleEngine = require('../services/ruleEngine');
const riskScorer = require('../services/riskScorer');
const subscriptionService = require('../services/subscription');
const alertsService = require('../services/alerts');
const riskTracking = require('../services/riskTracking');
const emailEventService = require('../services/emailEventService');
const emailService = require('../services/emailService');

// Number of concurrent jobs this worker can process
const CONCURRENCY = parseInt(process.env.SCAN_WORKER_CONCURRENCY || '2', 10);

console.log(`🔄 Starting scan worker with concurrency: ${CONCURRENCY}`);

// Process scan jobs
scanQueue.process('scan', CONCURRENCY, async (job) => {
  const { scanId, url, companyLocation, maxPages, userId } = job.data;
  
  console.log(`🔍 Processing scan ${scanId} for ${url}`);
  
  const client = await pool.connect();
  const scanner = new WebsiteScanner();
  
  try {
    // Update scan status to running
    await client.query('UPDATE scans SET status = $1 WHERE id = $2', ['running', scanId]);
    job.progress(5);
    
    // Get website and user info
    const scanInfo = await client.query(
      `SELECT s.website_id, s.user_id, w.baseline_scan_id, w.baseline_hash, w.domain, w.team_id
       FROM scans s
       JOIN websites w ON s.website_id = w.id
       WHERE s.id = $1`,
      [scanId]
    );
    
    if (scanInfo.rows.length === 0) {
      throw new Error('Scan not found in database');
    }
    
    const { website_id, user_id, baseline_scan_id, baseline_hash, domain, team_id } = scanInfo.rows[0];
    job.progress(10);
    
    // Step 1: Crawl website
    console.log(`📡 Crawling ${url}...`);
    const scanData = await scanner.crawl(url, { maxPages: maxPages || 500 });
    job.progress(50);
    
    // Step 2: Determine jurisdictions
    console.log(`🌍 Determining jurisdictions...`);
    const jurisdictionResult = await jurisdictionService.determineJurisdictions(scanData, companyLocation);
    const applicableLaws = await jurisdictionService.getApplicableLaws(jurisdictionResult.jurisdictions);
    job.progress(60);
    
    // Step 3: Evaluate rules
    console.log(`📋 Evaluating compliance rules...`);
    const subscription = await subscriptionService.getUserPlan(user_id);
    let findings = await ruleEngine.evaluateRules(scanData, applicableLaws);
    
    // Free and Basic plans: ADA only
    if (subscription.plan === 'free' || subscription.plan === 'basic') {
      findings = findings.filter(f => f.finding_type === 'accessibility');
    }
    job.progress(70);
    
    // Step 4: Calculate risk score
    const riskScore = riskScorer.calculateRiskScore(findings);
    const riskLevel = riskScorer.getRiskLevel(riskScore);
    job.progress(75);
    
    await client.query('BEGIN');
    
    // Generate baseline hash for change detection
    const newBaselineHash = riskTracking.generateBaselineHash(scanData);
    const hashComparison = riskTracking.compareBaselines(baseline_hash, newBaselineHash);
    
    // Update scan record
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
    job.progress(80);
    
    // Save findings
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
    job.progress(85);
    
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
    job.progress(90);
    
    // Create alerts if risk increased
    if (baseline_scan_id) {
      const previousScan = await client.query(
        'SELECT risk_score, risk_level FROM scans WHERE id = $1',
        [baseline_scan_id]
      );
      
      if (previousScan.rows.length > 0) {
        const prevScore = previousScan.rows[0].risk_score;
        const prevLevel = previousScan.rows[0].risk_level;
        
        if (riskScore > prevScore) {
          // Risk increased - notify with webhooks
          await alertsService.notifyRiskIncrease(
            user_id,
            website_id,
            scanId,
            prevScore,
            riskScore,
            prevLevel,
            riskLevel,
            domain || url,
            team_id
          );
        } else if (riskScore < prevScore) {
          // Risk decreased - webhook only (positive news)
          await alertsService.notifyRiskDecrease(
            user_id,
            website_id,
            scanId,
            prevScore,
            riskScore,
            domain || url,
            team_id
          );
        }
        
        // Check for new high-severity violations
        const newHighSeverity = findings.filter(f => f.severity === 'high').length;
        const prevHighSeverity = await client.query(
          `SELECT COUNT(*) as count FROM findings WHERE scan_id = $1 AND severity = 'high'`,
          [baseline_scan_id]
        );
        const prevHighCount = parseInt(prevHighSeverity.rows[0]?.count || 0, 10);
        
        if (newHighSeverity > prevHighCount) {
          await alertsService.notifyNewViolations(
            user_id,
            website_id,
            scanId,
            'high',
            newHighSeverity - prevHighCount,
            domain || url,
            team_id
          );
        }
      }
    }
    
    await client.query('COMMIT');
    job.progress(100);
    
    // Send scan complete notification with webhooks
    await alertsService.notifyScanComplete(
      user_id,
      website_id,
      scanId,
      riskScore,
      riskLevel,
      findings.length,
      domain || url,
      team_id
    );
    
    // Send scan report email for paid users (respect automated_scan_reports preference)
    try {
      const userSubResult = await pool.query(
        `SELECT sub.plan, s.is_trial_scan, s.is_automated, u.email,
                COALESCE(p.automated_scan_reports, TRUE) as automated_scan_reports
         FROM scans s
         JOIN users u ON s.user_id = u.id
         LEFT JOIN subscriptions sub ON u.id = sub.user_id
         LEFT JOIN user_email_preferences p ON u.id = p.user_id
         WHERE s.id = $1`,
        [scanId]
      );
      
      if (userSubResult.rows.length > 0) {
        const { plan: userPlan, is_trial_scan, is_automated, email: userEmail, automated_scan_reports } = userSubResult.rows[0];
        const reportsEnabled = automated_scan_reports !== false;
        
        if (is_trial_scan) {
          // Free trial scan — send anti-churn email
          emailService.sendTrialScanEmail(scanId, user_id).catch(err => {
            console.error(`Failed to send trial scan email for scan ${scanId}:`, err);
          });
        } else if (['basic', 'pro', 'agency', 'enterprise'].includes(userPlan) && reportsEnabled) {
          if (is_automated) {
            // Automated scan — send professional automated report email
            emailService.sendAutomatedScanReportEmail(scanId, user_id).catch(err => {
              console.error(`Failed to send automated scan report email for scan ${scanId}:`, err);
            });
          } else {
            // Manual scan on paid plan — send standard report with PDF
            emailService.sendReportEmail(scanId, user_id, userEmail).catch(err => {
              console.error(`Failed to send scan report email for scan ${scanId}:`, err);
            });
          }
        }
      }
    } catch (emailErr) {
      console.error(`Failed to send report email for scan ${scanId}:`, emailErr);
    }
    
    // Evaluate scan quota emails after each scan completion
    // This triggers urgency emails when user is running low on scans
    emailEventService.evaluateQuotaEmails(user_id).catch(err => {
      console.error(`Failed to evaluate quota emails for user ${user_id}:`, err);
    });
    
    console.log(`✅ Scan ${scanId} completed: ${findings.length} findings, risk score: ${riskScore}`);
    
    return {
      scanId,
      riskScore,
      riskLevel,
      findingsCount: findings.length,
      pagesScanned: Object.keys(scanData.pages || {}).length,
      changed: hashComparison.changed,
    };
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error(`❌ Scan ${scanId} failed:`, error.message);
    
    // Update scan status to failed
    await client.query(
      'UPDATE scans SET status = $1, completed_at = CURRENT_TIMESTAMP WHERE id = $2',
      ['failed', scanId]
    );
    
    throw error; // Re-throw to let Bull handle retries
    
  } finally {
    await scanner.close();
    client.release();
  }
});

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  console.log('📛 SIGTERM received, closing worker...');
  await scanQueue.close();
  await pool.end();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('📛 SIGINT received, closing worker...');
  await scanQueue.close();
  await pool.end();
  process.exit(0);
});

// Worker health check - log stats periodically
setInterval(async () => {
  try {
    const [waiting, active] = await Promise.all([
      scanQueue.getWaitingCount(),
      scanQueue.getActiveCount(),
    ]);
    console.log(`📊 Queue stats - Waiting: ${waiting}, Active: ${active}`);
  } catch (error) {
    console.error('Failed to get queue stats:', error.message);
  }
}, 60000); // Every minute

console.log('✅ Scan worker is ready and listening for jobs');


