# PostgreSQL Database Setup Guide

This guide will help you set up PostgreSQL for Sentinel.ai.

## Step 1: Install PostgreSQL

### macOS (using Homebrew)
```bash
brew install postgresql@14
brew services start postgresql@14
```

### macOS (using Postgres.app)
Download from: https://postgresapp.com/

### Linux (Ubuntu/Debian)
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
```

### Windows
Download the installer from: https://www.postgresql.org/download/windows/

## Step 2: Verify PostgreSQL is Running

```bash
# Check if PostgreSQL is running
psql --version

# On macOS with Homebrew:
psql postgres

# On Linux:
sudo -u postgres psql
```

## Step 3: Create the Database

### Option A: Using psql command line

```bash
# Connect to PostgreSQL
psql postgres

# Or if you need to specify user:
psql -U postgres
```

Then in the PostgreSQL prompt:
```sql
-- Create database
CREATE DATABASE sentinel;

-- Create a user (optional, you can use your system user)
CREATE USER sentinel_user WITH PASSWORD 'your_password';

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE sentinel TO sentinel_user;

-- Exit psql
\q
```

### Option B: Using createdb command

```bash
# Using default postgres user
createdb sentinel

# Or with a specific user
createdb -U postgres sentinel
```

## Step 4: Configure Connection String

Update your `.env` file with the database connection string:

```bash
# Format: postgresql://[user]:[password]@[host]:[port]/[database]

# Example 1: Using default postgres user (no password)
DATABASE_URL=postgresql://postgres@localhost:5432/sentinel

# Example 2: With password
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/sentinel

# Example 3: With custom user
DATABASE_URL=postgresql://sentinel_user:your_password@localhost:5432/sentinel

# Example 4: Remote database
DATABASE_URL=postgresql://user:password@your-host.com:5432/sentinel
```

### Common Connection Strings:

**Local with default user (no password):**
```
DATABASE_URL=postgresql://localhost:5432/sentinel
```

**Local with postgres user:**
```
DATABASE_URL=postgresql://postgres@localhost:5432/sentinel
```

**Local with password:**
```
DATABASE_URL=postgresql://postgres:mypassword@localhost:5432/sentinel
```

## Step 5: Test the Connection

You can test if the connection works:

```bash
# Using psql
psql $DATABASE_URL

# Or if you have the connection string in .env:
source .env
psql $DATABASE_URL
```

## Step 6: Run Migrations

Once your database is created and `.env` is configured:

```bash
# Run migrations to create all tables
npm run db:migrate
```

This will create:
- users
- subscriptions
- websites
- scans
- findings
- laws
- rules

## Step 7: Seed the Database

Populate the database with legal frameworks and rules:

```bash
npm run db:seed
```

This adds:
- 5 legal frameworks (GDPR, ADA, CalOPPA, COPPA, ePrivacy)
- 15+ compliance rules

## Troubleshooting

### "Connection refused" error
- Make sure PostgreSQL is running:
  ```bash
  # macOS with Homebrew
  brew services list
  
  # Linux
  sudo systemctl status postgresql
  ```

### "Database does not exist" error
- Make sure you created the database:
  ```sql
  CREATE DATABASE sentinel;
  ```

### "Password authentication failed"
- Check your password in the connection string
- Or use a user without a password (local development)
- Reset password:
  ```sql
  ALTER USER postgres WITH PASSWORD 'new_password';
  ```

### "Permission denied" error
- Grant proper permissions:
  ```sql
  GRANT ALL PRIVILEGES ON DATABASE sentinel TO your_user;
  ```

### Find your PostgreSQL port
```bash
# Check PostgreSQL config
psql -c "SHOW port;"

# Or check if it's running
lsof -i :5432
```

### Reset the database (if needed)
```bash
# Drop and recreate
psql postgres -c "DROP DATABASE IF EXISTS sentinel;"
psql postgres -c "CREATE DATABASE sentinel;"
npm run db:migrate
npm run db:seed
```

## Quick Setup Script

For a quick setup on macOS/Linux:

```bash
# Create database
createdb sentinel

# Or with postgres user
createdb -U postgres sentinel

# Update .env with connection string
echo "DATABASE_URL=postgresql://localhost:5432/sentinel" >> .env

# Run migrations and seed
npm run db:migrate
npm run db:seed
```

## Using Docker (Alternative)

If you prefer Docker:

```bash
# Run PostgreSQL in Docker
docker run --name sentinel-postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=sentinel \
  -p 5432:5432 \
  -d postgres:14

# Connection string:
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/sentinel
```

## Verify Setup

After setup, verify everything works:

```bash
# Connect to database
psql $DATABASE_URL

# Check tables
\dt

# Check laws
SELECT * FROM laws;

# Check rules
SELECT COUNT(*) FROM rules;

# Exit
\q
```

You should see:
- 5 laws (GDPR, ADA, CalOPPA, COPPA, EPRIVACY)
- 15+ rules

## Next Steps

Once the database is set up:
1. Start the backend: `npm run server`
2. Start the frontend: `npm run dev`
3. Create an account and run your first scan!






