/**
 * Auto-Scheduler Service
 * 
 * Automatically runs scans for paid users based on their plan limits.
 * Distributes scans evenly across the month so users get consistent monitoring.
 * 
 * Key behaviors:
 * - Runs daily at 6 AM UTC to check if any paid user is "due" for an automated scan
 * - Manual scans count toward the monthly quota (so auto-scans adapt accordingly)
 * - Multi-website users get scans distributed across their sites (round-robin)
 * - Respects plan limits: Basic=2/mo, Pro=4/mo, Agency=10/mo, Enterprise=unlimited
 * 
 * Algorithm:
 *   For each paid user:
 *     expectedByNow = ceil(dayOfMonth * scansPerMonth / daysInMonth)
 *     if (totalScansThisMonth < expectedByNow) → trigger automated scan
 *   This ensures even distribution and gracefully handles manual scans counting toward quota.
 */

const cron = require('node-cron');
const pool = require('../db/connection');
const { addScanJob, isQueueEnabled } = require('./scanQueue');
const subscriptionService = require('./subscription');
const { getPlan } = require('./subscriptionPlans');

// Track active cron jobs
const activeJobs = new Map();

/**
 * Calculate how many scans should have happened by a given day of the month.
 * Distributes scans evenly across the month.
 * 
 * Example (Pro = 4 scans/month, 28-day month):
 *   Day  1 → expected 1   Day  8 → expected 2
 *   Day 15 → expected 3   Day 22 → expected 4
 */
function getExpectedScansByDay(scansPerMonth, dayOfMonth, daysInMonth) {
  if (scansPerMonth === 0) return 0;
  if (scansPerMonth === -1) return dayOfMonth; // Enterprise: scan every day
  return Math.ceil(dayOfMonth * scansPerMonth / daysInMonth);
}

/**
 * Get total scans used this month for a user (across all websites).
 * This counts BOTH manual and automated scans.
 */
async function getTotalScansThisMonth(userId, client = pool) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  
  const result = await client.query(
    `SELECT COALESCE(SUM(scans_count), 0) as total
     FROM scan_quotas
     WHERE user_id = $1 AND year = $2 AND month = $3`,
    [userId, year, month]
  );
  
  return parseInt(result.rows[0].total, 10);
}

/**
 * Get the next website to scan for a user.
 * Picks the website with the oldest last automated scan (round-robin effect).
 */
async function getNextWebsiteToScan(userId, client = pool) {
  const result = await client.query(
    `SELECT w.id, w.url, w.domain, w.company_location,
            MAX(s.completed_at) FILTER (WHERE s.is_automated = TRUE) as last_auto_scan,
            MAX(s.completed_at) as last_any_scan
     FROM websites w
     LEFT JOIN scans s ON w.id = s.website_id AND s.status = 'completed'
     WHERE w.user_id = $1
     GROUP BY w.id, w.url, w.domain, w.company_location
     ORDER BY last_auto_scan ASC NULLS FIRST, last_any_scan ASC NULLS FIRST
     LIMIT 1`,
    [userId]
  );
  
  return result.rows[0] || null;
}

/**
 * Check if a specific user needs an automated scan today.
 * Returns { needed: boolean, reason: string }
 */
async function checkUserNeedsScan(userId, plan) {
  const planConfig = getPlan(plan);
  const scansPerMonth = planConfig.features.scansPerMonth;
  
  if (scansPerMonth === 0) {
    return { needed: false, reason: 'free_plan' };
  }
  
  const scansUsed = await getTotalScansThisMonth(userId);
  
  // Check hard limit
  if (scansPerMonth > 0 && scansUsed >= scansPerMonth) {
    return { needed: false, reason: 'quota_reached', scansUsed, scansPerMonth };
  }
  
  const now = new Date();
  const dayOfMonth = now.getDate();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const expectedByNow = getExpectedScansByDay(scansPerMonth, dayOfMonth, daysInMonth);
  
  if (scansUsed >= expectedByNow) {
    return { needed: false, reason: 'on_schedule', scansUsed, expectedByNow };
  }
  
  return { needed: true, reason: 'behind_schedule', scansUsed, expectedByNow, scansPerMonth };
}

/**
 * Process automated scans for all paid users.
 * This is the main function that runs daily.
 */
async function processAutomatedScans() {
  const startTime = Date.now();
  console.log('🤖 Starting automated scan processing...');
  
  if (!isQueueEnabled()) {
    console.warn('🤖 Auto-scheduler: Scan queue is not enabled (USE_SCAN_QUEUE !== "true"). Skipping automated scans.');
    return { scansCreated: 0, scansSkipped: 0, usersChecked: 0 };
  }
  
  const client = await pool.connect();
  
  try {
    // Get all paid users with active subscriptions, at least one website,
    // and automated scan reports enabled (opt-in; default true if no preference)
    const usersResult = await client.query(
      `SELECT DISTINCT u.id as user_id, u.email, u.name, 
              sub.plan, sub.status as sub_status
       FROM users u
       JOIN subscriptions sub ON u.id = sub.user_id
       JOIN websites w ON u.id = w.user_id
       LEFT JOIN user_email_preferences p ON u.id = p.user_id
       WHERE sub.plan IN ('basic', 'pro', 'agency', 'enterprise')
         AND sub.status = 'active'
         AND (sub.cancel_at_period_end = FALSE OR sub.current_period_end > NOW())
         AND (p.automated_scan_reports IS NULL OR p.automated_scan_reports = TRUE)
       ORDER BY u.id`
    );
    
    let scansCreated = 0;
    let scansSkipped = 0;
    
    for (const user of usersResult.rows) {
      try {
        // Check if user needs a scan today
        const check = await checkUserNeedsScan(user.user_id, user.plan);
        
        if (!check.needed) {
          scansSkipped++;
          continue;
        }
        
        // Find the best website to scan (round-robin across websites)
        const website = await getNextWebsiteToScan(user.user_id, client);
        if (!website) {
          scansSkipped++;
          continue;
        }
        
        // Check if there's already a pending/running scan for this website
        const activeScan = await client.query(
          `SELECT id FROM scans 
           WHERE website_id = $1 AND status IN ('pending', 'running')
           LIMIT 1`,
          [website.id]
        );
        
        if (activeScan.rows.length > 0) {
          console.log(`🤖 Skipping ${website.domain} — scan already in progress`);
          scansSkipped++;
          continue;
        }
        
        // Get max pages for user's plan
        const maxPages = await subscriptionService.getMaxPages(user.user_id);
        
        // Create the automated scan
        const scanResult = await client.query(
          `INSERT INTO scans (website_id, user_id, status, started_at, is_automated) 
           VALUES ($1, $2, 'pending', CURRENT_TIMESTAMP, TRUE) 
           RETURNING id`,
          [website.id, user.user_id]
        );
        
        const scanId = scanResult.rows[0].id;
        
        // Increment scan quota
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth() + 1;
        await client.query(
          `INSERT INTO scan_quotas (user_id, website_id, year, month, scans_count)
           VALUES ($1, $2, $3, $4, 1)
           ON CONFLICT (user_id, website_id, year, month)
           DO UPDATE SET scans_count = scan_quotas.scans_count + 1`,
          [user.user_id, website.id, year, month]
        );
        
        // Queue the scan job
        await addScanJob({
          scanId,
          url: website.url,
          companyLocation: website.company_location,
          maxPages,
          userId: user.user_id,
          isAutomated: true,
        });
        
        scansCreated++;
        console.log(`🤖 Auto-scan created: ${scanId} for ${website.domain} (${user.email}, plan: ${user.plan}, scans: ${check.scansUsed + 1}/${check.scansPerMonth})`);
        
      } catch (error) {
        scansSkipped++;
        console.error(`❌ Auto-scheduler failed for user ${user.user_id}:`, error.message);
      }
    }
    
    const duration = Date.now() - startTime;
    console.log(`🤖 Auto-scheduler complete: ${scansCreated} created, ${scansSkipped} skipped, ${usersResult.rows.length} users checked (${duration}ms)`);
    
    return { scansCreated, scansSkipped, usersChecked: usersResult.rows.length };
    
  } catch (error) {
    console.error('❌ Auto-scheduler error:', error);
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Start the auto-scheduler cron job.
 * Runs daily at 6 AM UTC.
 */
function startAutoScheduler() {
  const job = cron.schedule('0 6 * * *', async () => {
    console.log('🤖 Triggered: Daily auto-scheduler (6 AM UTC)');
    try {
      await processAutomatedScans();
    } catch (error) {
      console.error('🤖 Auto-scheduler cron error:', error);
    }
  }, {
    scheduled: true,
    timezone: 'UTC',
  });
  
  activeJobs.set('auto-scheduler', job);
  console.log('🤖 Auto-scheduler started (runs daily at 6 AM UTC)');
  
  // Run on startup after a short delay (let other services initialize first)
  setTimeout(() => {
    console.log('🤖 Running initial auto-scheduler check...');
    processAutomatedScans().catch(err => {
      console.error('🤖 Initial auto-scheduler run failed:', err.message);
    });
  }, 10000); // 10 second delay
}

/**
 * Stop the auto-scheduler
 */
function stopAutoScheduler() {
  for (const [name, job] of activeJobs) {
    job.stop();
    console.log(`Stopped auto-scheduler job: ${name}`);
  }
  activeJobs.clear();
}

module.exports = {
  startAutoScheduler,
  stopAutoScheduler,
  processAutomatedScans,
  getExpectedScansByDay,
  getTotalScansThisMonth,
  checkUserNeedsScan,
};
