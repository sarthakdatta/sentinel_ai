const pool = require('./connection');
const fs = require('fs');
const path = require('path');

async function migrateSubscriptions() {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // Read and execute migration
    const migration = fs.readFileSync(
      path.join(__dirname, 'migrations', 'add_subscription_columns.sql'),
      'utf8'
    );
    await client.query(migration);
    
    await client.query('COMMIT');
    console.log('✅ Subscription migration completed successfully');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Migration failed:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

if (require.main === module) {
  migrateSubscriptions().catch(console.error);
}

module.exports = migrateSubscriptions;






