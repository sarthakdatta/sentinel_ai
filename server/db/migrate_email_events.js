/**
 * Migration: Add Email Events Tables
 * 
 * Run with: node server/db/migrate_email_events.js
 * 
 * This migration adds:
 * - email_events table for tracking sent emails
 * - user_email_preferences table for email settings
 */

const fs = require('fs');
const path = require('path');
const pool = require('./connection');

async function migrate() {
  console.log('🗄️  Running email events migration...');
  
  try {
    const migrationPath = path.join(__dirname, 'migrations', 'add_email_events.sql');
    const sql = fs.readFileSync(migrationPath, 'utf-8');
    
    await pool.query(sql);
    
    console.log('✅ Email events migration completed successfully');
    console.log('');
    console.log('Tables created:');
    console.log('  - email_events (tracks all sent emails)');
    console.log('  - user_email_preferences (user email settings)');
    console.log('');
    console.log('Indexes created for optimal query performance.');
    
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    throw error;
  } finally {
    await pool.end();
  }
}

// Run if called directly
if (require.main === module) {
  migrate()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = migrate;

