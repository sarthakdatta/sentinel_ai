require('dotenv').config();
console.log('DATABASE_URL = ', process.env.DATABASE_URL);

const { Pool } = require('pg');
const url = require('url');

// Parse connection string to handle SSL mode properly
const dbUrl = process.env.DATABASE_URL;
const isSupabase = dbUrl?.includes('supabase');
const isLocalhost = dbUrl?.includes('localhost') || dbUrl?.includes('127.0.0.1');

// Parse URL to check for sslmode parameter
let parsedUrl;
let sslMode = null;
let cleanConnectionString = dbUrl;
try {
  parsedUrl = new URL(dbUrl);
  sslMode = parsedUrl.searchParams.get('sslmode');
  // Remove sslmode from connection string as we'll handle it explicitly
  if (sslMode) {
    parsedUrl.searchParams.delete('sslmode');
    cleanConnectionString = parsedUrl.toString();
  }
} catch (e) {
  // If URL parsing fails, use the connection string as-is
}

// Build pool configuration
const poolConfig = {
  connectionString: cleanConnectionString, // Use cleaned connection string without sslmode param
  max: 10, // Increased pool size
  idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
  connectionTimeoutMillis: 20000, // Increased timeout for remote connections
  // statement_timeout removed - not supported by Fly.io managed Postgres (pgbouncer)
  keepAlive: true, // Enable TCP keep-alive
  keepAliveInitialDelayMillis: 10000, // Start keep-alive after 10 seconds
};

// Handle SSL configuration
if (isLocalhost) {
  poolConfig.ssl = false;
} else if (isSupabase) {
  // For Supabase, respect sslmode from connection string
  // If sslmode=no-verify or require, we need SSL but don't verify cert
  if (sslMode === 'no-verify' || sslMode === 'require' || !sslMode) {
    poolConfig.ssl = { rejectUnauthorized: false };
  } else if (sslMode === 'disable') {
    poolConfig.ssl = false;
  } else {
    // Default for Supabase: use SSL without verification
    poolConfig.ssl = { rejectUnauthorized: false };
  }
} else {
  // For other remote databases, use SSL
  poolConfig.ssl = { rejectUnauthorized: false };
}

// For Supabase pooler, don't set min connections (let pooler handle it)
if (!isSupabase) {
  poolConfig.min = 2; // Minimum connections to keep alive
}

const pool = new Pool(poolConfig);

// Handle pool errors without crashing
pool.on('error', (err, client) => {
  console.error('Unexpected error on idle client:', err.message);
  console.error('Error code:', err.code);
  console.error('Error details:', {
    name: err.name,
    severity: err.severity,
    state: err.state
  });
  // Don't exit the process - let the pool handle reconnection
});

// Test connection on startup with retry logic
async function testConnection(retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      const result = await pool.query('SELECT NOW()');
      console.log('✅ Database connection established');
      return;
    } catch (err) {
      console.error(`❌ Database connection attempt ${i + 1} failed:`, err.message);
      if (err.code) {
        console.error('Error code:', err.code);
      }
      if (i < retries - 1) {
        console.log(`Retrying in 2 seconds...`);
        await new Promise(resolve => setTimeout(resolve, 2000));
      } else {
        console.error('\n⚠️  Database connection failed after all retries');
        console.error('Please check the following:');
        console.error('1. Verify your DATABASE_URL in .env file is correct');
        console.error('2. Check if your Supabase project is paused or unavailable');
        console.error('3. Verify your Supabase credentials are correct');
        console.error('4. Check IP restrictions in your Supabase project settings');
        if (isSupabase) {
          console.error('5. Try using the direct connection URL instead of the pooler URL');
          console.error('   (Get it from: Supabase Dashboard > Settings > Database > Connection string)');
        }
      }
    }
  }
}

testConnection();

// Helper function to execute queries with automatic retry on connection errors
pool.queryWithRetry = async function(text, params, retries = 2) {
  for (let i = 0; i <= retries; i++) {
    try {
      return await pool.query(text, params);
    } catch (err) {
      // Retry on connection errors
      if ((err.code === 'ECONNRESET' || 
           err.message?.includes('Connection terminated') ||
           err.message?.includes('Connection closed') ||
           err.code === '57P01' || // admin shutdown
           err.code === '57P02' || // crash shutdown
           err.code === '57P03') && i < retries) {
        console.warn(`Query failed, retrying (${i + 1}/${retries}):`, err.message);
        await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1))); // Exponential backoff
        continue;
      }
      throw err;
    }
  }
};

module.exports = pool;


