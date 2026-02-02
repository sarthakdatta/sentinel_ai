/**
 * Email System Test Script
 * 
 * Tests email functionality without affecting real users
 * Run: node scripts/test-email.js
 */

require('dotenv').config();
const emailService = require('../server/services/emailService');
const pool = require('../server/db/connection');

// ANSI color codes for pretty output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function success(msg) {
  console.log(`${colors.green}✓${colors.reset} ${msg}`);
}

function error(msg) {
  console.log(`${colors.red}✗${colors.reset} ${msg}`);
}

function info(msg) {
  console.log(`${colors.cyan}ℹ${colors.reset} ${msg}`);
}

function warn(msg) {
  console.log(`${colors.yellow}⚠${colors.reset} ${msg}`);
}

async function testEmailConfiguration() {
  console.log('\n' + colors.cyan + '='.repeat(60) + colors.reset);
  console.log(colors.cyan + 'Sentinel Email System Test' + colors.reset);
  console.log(colors.cyan + '='.repeat(60) + colors.reset + '\n');

  // Test 1: Check environment variables
  info('Test 1: Checking environment variables...');
  const requiredVars = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS'];
  const missingVars = requiredVars.filter(v => !process.env[v]);
  
  if (missingVars.length > 0) {
    error(`Missing environment variables: ${missingVars.join(', ')}`);
    warn('Add these to your .env file or Fly.io secrets');
    return false;
  }
  
  success('All required environment variables are set');
  console.log('  SMTP_HOST:', process.env.SMTP_HOST);
  console.log('  SMTP_PORT:', process.env.SMTP_PORT);
  console.log('  SMTP_USER:', process.env.SMTP_USER);
  console.log('  EMAIL_FROM:', process.env.EMAIL_FROM || 'Not set (will use SMTP_USER)');
  console.log('');

  // Test 2: Check email transporter
  info('Test 2: Checking email transporter initialization...');
  if (!emailService.transporter) {
    error('Email transporter not initialized');
    warn('Check your SMTP credentials');
    return false;
  }
  success('Email transporter initialized');
  console.log('');

  // Test 3: Verify SMTP connection
  info('Test 3: Testing SMTP connection...');
  try {
    await emailService.transporter.verify();
    success('SMTP connection successful');
    console.log('');
  } catch (err) {
    error('SMTP connection failed: ' + err.message);
    warn('Common issues:');
    console.log('  - Wrong password');
    console.log('  - SMTP AUTH disabled in email provider');
    console.log('  - Firewall blocking port 587');
    console.log('  - MFA enabled (use app password)');
    return false;
  }

  // Test 4: Check database connection
  info('Test 4: Checking database connection...');
  try {
    const result = await pool.query('SELECT NOW()');
    success('Database connection successful');
    console.log('');
  } catch (err) {
    error('Database connection failed: ' + err.message);
    return false;
  }

  // Test 5: Get a test user
  info('Test 5: Finding test user with paid subscription...');
  try {
    const userResult = await pool.query(`
      SELECT u.id, u.email, u.name, s.plan
      FROM users u
      LEFT JOIN subscriptions s ON u.id = s.user_id
      WHERE u.email NOT LIKE '%@example.com'
      ORDER BY u.created_at DESC
      LIMIT 1
    `);

    if (userResult.rows.length === 0) {
      warn('No users found in database');
      warn('Create a test user first to test emails');
      return true; // Config is OK, just no users yet
    }

    const testUser = userResult.rows[0];
    success(`Found test user: ${testUser.email} (plan: ${testUser.plan || 'free'})`);
    console.log('');

    // Test 6: Ask if they want to send a test email
    info('Test 6: Send test email?');
    console.log('');
    console.log('  Would you like to send a test welcome email to this user?');
    console.log(`  Email: ${testUser.email}`);
    console.log('');
    console.log('  To send test email, run:');
    console.log(colors.yellow + `  node -e "require('./server/services/emailEventService').triggerWelcomeEmail('${testUser.id}')"`);
    console.log(colors.reset);

    // Check recent scans for this user
    const scanResult = await pool.query(`
      SELECT s.id, s.status, s.completed_at, w.domain
      FROM scans s
      JOIN websites w ON s.website_id = w.id
      WHERE s.user_id = $1 AND s.status = 'completed'
      ORDER BY s.completed_at DESC
      LIMIT 1
    `, [testUser.id]);

    if (scanResult.rows.length > 0) {
      const scan = scanResult.rows[0];
      console.log('  To send test scan report email, run:');
      console.log(colors.yellow + `  node -e "require('./server/services/emailService').sendReportEmail('${scan.id}', '${testUser.id}', '${testUser.email}')"`);
      console.log(colors.reset);
    }

  } catch (err) {
    error('Failed to query users: ' + err.message);
    return false;
  }

  // Test 7: Check email_events table
  info('Test 7: Checking email history...');
  try {
    const eventsResult = await pool.query(`
      SELECT 
        email_type,
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'sent' THEN 1 END) as sent,
        COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed
      FROM email_events
      WHERE sent_at >= NOW() - INTERVAL '7 days'
      GROUP BY email_type
      ORDER BY total DESC
    `);

    if (eventsResult.rows.length === 0) {
      info('No emails sent in the last 7 days');
    } else {
      success('Email history found:');
      console.log('');
      console.log('  Email Type                    | Total | Sent | Failed');
      console.log('  ' + '-'.repeat(58));
      eventsResult.rows.forEach(row => {
        const type = row.email_type.padEnd(28);
        const total = row.total.toString().padStart(5);
        const sent = row.sent.toString().padStart(4);
        const failed = row.failed.toString().padStart(6);
        console.log(`  ${type} | ${total} | ${sent} | ${failed}`);
      });
    }
    console.log('');
  } catch (err) {
    warn('Could not query email history: ' + err.message);
    console.log('');
  }

  // All tests passed!
  console.log(colors.green + '='.repeat(60) + colors.reset);
  success('All tests passed! Email system is configured correctly.');
  console.log(colors.green + '='.repeat(60) + colors.reset + '\n');

  return true;
}

// Run tests
testEmailConfiguration()
  .then(success => {
    process.exit(success ? 0 : 1);
  })
  .catch(err => {
    error('Test script failed: ' + err.message);
    console.error(err);
    process.exit(1);
  });
