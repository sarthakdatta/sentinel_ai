const fs = require('fs');
const path = require('path');
const pool = require('./connection');

async function migrate() {
  const client = await pool.connect();
  
  try {
    console.log('Running migration: add_schedules_and_auth_tables...');
    
    const migrationPath = path.join(__dirname, 'migrations', 'add_schedules_and_auth_tables.sql');
    const sql = fs.readFileSync(migrationPath, 'utf8');
    
    await client.query('BEGIN');
    await client.query(sql);
    await client.query('COMMIT');
    
    console.log('✅ Migration completed successfully');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Migration failed:', error.message);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

if (require.main === module) {
  migrate()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = migrate;






