const cron = require('node-cron');
const pool = require('../db/connection');
const { addScanJob } = require('./scanQueue');
const subscriptionService = require('./subscription');

// Store active cron jobs
const activeJobs = new Map();

/**
 * Calculate the next run time based on schedule settings
 */
function calculateNextRunTime(schedule) {
  const now = new Date();
  let nextRun = new Date();
  
  // Parse time of day
  const [hours, minutes] = (schedule.time_of_day || '09:00:00').split(':').map(Number);
  
  switch (schedule.frequency) {
    case 'daily':
      nextRun.setHours(hours, minutes, 0, 0);
      // If time has passed today, schedule for tomorrow
      if (nextRun <= now) {
        nextRun.setDate(nextRun.getDate() + 1);
      }
      break;
      
    case 'weekly':
      const targetDay = schedule.day_of_week ?? 1; // Default to Monday
      nextRun.setHours(hours, minutes, 0, 0);
      
      // Calculate days until next target day
      const currentDay = now.getDay();
      let daysUntilTarget = targetDay - currentDay;
      
      if (daysUntilTarget < 0 || (daysUntilTarget === 0 && nextRun <= now)) {
        daysUntilTarget += 7;
      }
      
      nextRun.setDate(nextRun.getDate() + daysUntilTarget);
      break;
      
    case 'monthly':
      const targetDate = schedule.day_of_month ?? 1; // Default to 1st
      nextRun.setDate(targetDate);
      nextRun.setHours(hours, minutes, 0, 0);
      
      // If date has passed this month, schedule for next month
      if (nextRun <= now) {
        nextRun.setMonth(nextRun.getMonth() + 1);
      }
      break;
  }
  
  return nextRun;
}

/**
 * Process scheduled scans that are due
 */
async function processScheduledScans() {
  const client = await pool.connect();
  
  try {
    // Get all enabled schedules that are due
    const result = await client.query(
      `SELECT ss.*, w.url, w.company_location, u.id as user_id
       FROM scan_schedules ss
       JOIN websites w ON ss.website_id = w.id
       JOIN users u ON ss.user_id = u.id
       WHERE ss.enabled = TRUE
         AND (ss.next_run_at IS NULL OR ss.next_run_at <= NOW())
       ORDER BY ss.next_run_at ASC
       LIMIT 50`
    );
    
    console.log(`📅 Found ${result.rows.length} scheduled scans to process`);
    
    for (const schedule of result.rows) {
      try {
        // Check if user can still create scans (plan limits)
        const canScan = await subscriptionService.canCreateScan(schedule.user_id, schedule.website_id);
        
        if (!canScan.allowed) {
          console.log(`⚠️ Skipping scheduled scan for website ${schedule.website_id}: ${canScan.message}`);
          // Update next run time anyway
          const nextRun = calculateNextRunTime(schedule);
          await client.query(
            `UPDATE scan_schedules SET next_run_at = $1 WHERE id = $2`,
            [nextRun, schedule.id]
          );
          continue;
        }
        
        // Get max pages for user's plan
        const maxPages = await subscriptionService.getMaxPages(schedule.user_id);
        
        // Create the scan record (mark as automated since it's from a schedule)
        const scanResult = await client.query(
          `INSERT INTO scans (website_id, user_id, status, started_at, is_automated) 
           VALUES ($1, $2, 'pending', CURRENT_TIMESTAMP, TRUE) 
           RETURNING id`,
          [schedule.website_id, schedule.user_id]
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
          [schedule.user_id, schedule.website_id, year, month]
        );
        
        // Add to scan queue
        await addScanJob({
          scanId,
          url: schedule.url,
          companyLocation: schedule.company_location,
          maxPages,
          userId: schedule.user_id,
        });
        
        // Update schedule with last run and calculate next run
        const nextRun = calculateNextRunTime(schedule);
        await client.query(
          `UPDATE scan_schedules 
           SET last_run_at = NOW(), next_run_at = $1, updated_at = NOW()
           WHERE id = $2`,
          [nextRun, schedule.id]
        );
        
        console.log(`✅ Scheduled scan created: ${scanId} for ${schedule.url}, next run: ${nextRun.toISOString()}`);
        
      } catch (error) {
        console.error(`❌ Failed to process scheduled scan for website ${schedule.website_id}:`, error.message);
      }
    }
    
  } catch (error) {
    console.error('Error processing scheduled scans:', error);
  } finally {
    client.release();
  }
}

/**
 * Create or update a scan schedule for a website
 */
async function createSchedule(userId, websiteId, frequency, options = {}) {
  const {
    dayOfWeek = 1,
    dayOfMonth = 1,
    timeOfDay = '09:00:00',
    timezone = 'UTC',
  } = options;
  
  // Calculate initial next run time
  const schedule = { frequency, day_of_week: dayOfWeek, day_of_month: dayOfMonth, time_of_day: timeOfDay };
  const nextRun = calculateNextRunTime(schedule);
  
  const result = await pool.query(
    `INSERT INTO scan_schedules (user_id, website_id, frequency, day_of_week, day_of_month, time_of_day, timezone, next_run_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (website_id)
     DO UPDATE SET 
       frequency = EXCLUDED.frequency,
       day_of_week = EXCLUDED.day_of_week,
       day_of_month = EXCLUDED.day_of_month,
       time_of_day = EXCLUDED.time_of_day,
       timezone = EXCLUDED.timezone,
       next_run_at = EXCLUDED.next_run_at,
       enabled = TRUE,
       updated_at = NOW()
     RETURNING *`,
    [userId, websiteId, frequency, dayOfWeek, dayOfMonth, timeOfDay, timezone, nextRun]
  );
  
  return result.rows[0];
}

/**
 * Get schedule for a website
 */
async function getSchedule(websiteId, userId) {
  const result = await pool.query(
    `SELECT * FROM scan_schedules WHERE website_id = $1 AND user_id = $2`,
    [websiteId, userId]
  );
  return result.rows[0] || null;
}

/**
 * Get all schedules for a user
 */
async function getUserSchedules(userId) {
  const result = await pool.query(
    `SELECT ss.*, w.url, w.domain
     FROM scan_schedules ss
     JOIN websites w ON ss.website_id = w.id
     WHERE ss.user_id = $1
     ORDER BY ss.next_run_at ASC`,
    [userId]
  );
  return result.rows;
}

/**
 * Enable a schedule
 */
async function enableSchedule(scheduleId, userId) {
  const schedule = { frequency: 'daily' }; // Will be updated from DB
  const nextRun = calculateNextRunTime(schedule);
  
  const result = await pool.query(
    `UPDATE scan_schedules 
     SET enabled = TRUE, next_run_at = $1, updated_at = NOW()
     WHERE id = $2 AND user_id = $3
     RETURNING *`,
    [nextRun, scheduleId, userId]
  );
  
  return result.rows[0];
}

/**
 * Disable a schedule
 */
async function disableSchedule(scheduleId, userId) {
  const result = await pool.query(
    `UPDATE scan_schedules 
     SET enabled = FALSE, updated_at = NOW()
     WHERE id = $1 AND user_id = $2
     RETURNING *`,
    [scheduleId, userId]
  );
  
  return result.rows[0];
}

/**
 * Delete a schedule
 */
async function deleteSchedule(scheduleId, userId) {
  const result = await pool.query(
    `DELETE FROM scan_schedules WHERE id = $1 AND user_id = $2 RETURNING id`,
    [scheduleId, userId]
  );
  
  return result.rows.length > 0;
}

/**
 * Start the scheduler (call this when server starts)
 */
function startScheduler() {
  // Run every 5 minutes to check for due scheduled scans
  const job = cron.schedule('*/5 * * * *', () => {
    console.log('🕐 Checking for scheduled scans...');
    processScheduledScans();
  }, {
    scheduled: true,
    timezone: 'UTC',
  });
  
  activeJobs.set('main-scheduler', job);
  
  console.log('📅 Scan scheduler started (checking every 5 minutes)');
  
  // Also run immediately on startup
  processScheduledScans();
}

/**
 * Stop the scheduler (call on shutdown)
 */
function stopScheduler() {
  for (const [name, job] of activeJobs) {
    job.stop();
    console.log(`Stopped cron job: ${name}`);
  }
  activeJobs.clear();
}

module.exports = {
  startScheduler,
  stopScheduler,
  createSchedule,
  getSchedule,
  getUserSchedules,
  enableSchedule,
  disableSchedule,
  deleteSchedule,
  processScheduledScans,
  calculateNextRunTime,
};






