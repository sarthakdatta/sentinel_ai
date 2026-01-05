const pool = require('./connection');
const fs = require('fs');
const path = require('path');

async function migrate() {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // Create base tables from schema
    const schemaPath = path.join(__dirname, 'schema.sql');
    if (fs.existsSync(schemaPath)) {
      console.log('📦 Running base schema...');
      const schema = fs.readFileSync(schemaPath, 'utf8');
      await client.query(schema);
    }
    
    // Run all migration files in order
    const migrationsDir = path.join(__dirname, 'migrations');
    if (fs.existsSync(migrationsDir)) {
      const migrationFiles = fs.readdirSync(migrationsDir)
        .filter(f => f.endsWith('.sql'))
        .sort();
      
      for (const file of migrationFiles) {
        console.log(`📄 Running migration: ${file}`);
        const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
        try {
          await client.query(sql);
          console.log(`   ✓ ${file} applied`);
        } catch (err) {
          // Ignore "already exists" errors for idempotent migrations
          if (err.code === '42P07' || err.code === '42710' || err.message.includes('already exists')) {
            console.log(`   ⏭ ${file} skipped (already applied)`);
          } else {
            throw err;
          }
        }
      }
    }
    
    await client.query('COMMIT');
    console.log('✅ Database migration completed successfully');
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
  migrate().catch(console.error);
}

module.exports = migrate;
