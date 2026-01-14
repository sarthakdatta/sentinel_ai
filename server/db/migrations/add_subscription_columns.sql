-- Migration: Add subscription and anti-churn columns
-- Run this to add missing columns to existing databases

-- Add columns to subscriptions table
ALTER TABLE subscriptions 
ADD COLUMN IF NOT EXISTS billing_interval VARCHAR(20) DEFAULT 'monthly',
ADD COLUMN IF NOT EXISTS canceled_at TIMESTAMP,
ADD COLUMN IF NOT EXISTS cancel_at_period_end BOOLEAN DEFAULT FALSE;

-- Add unique constraint on user_id if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'subscriptions_user_id_key'
  ) THEN
    ALTER TABLE subscriptions ADD CONSTRAINT subscriptions_user_id_key UNIQUE (user_id);
  END IF;
END $$;

-- Add columns to websites table
ALTER TABLE websites
ADD COLUMN IF NOT EXISTS free_scan_used BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS baseline_scan_id UUID REFERENCES scans(id),
ADD COLUMN IF NOT EXISTS baseline_hash JSONB;

-- Create risk_score_history table if not exists
CREATE TABLE IF NOT EXISTS risk_score_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  website_id UUID NOT NULL REFERENCES websites(id) ON DELETE CASCADE,
  scan_id UUID REFERENCES scans(id) ON DELETE SET NULL,
  risk_score INTEGER NOT NULL,
  risk_level VARCHAR(20) NOT NULL,
  total_findings INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create alerts table if not exists
CREATE TABLE IF NOT EXISTS alerts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  website_id UUID NOT NULL REFERENCES websites(id) ON DELETE CASCADE,
  scan_id UUID REFERENCES scans(id) ON DELETE SET NULL,
  alert_type VARCHAR(50) NOT NULL,
  severity VARCHAR(20) NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create scan_quotas table if not exists
CREATE TABLE IF NOT EXISTS scan_quotas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  website_id UUID REFERENCES websites(id) ON DELETE CASCADE,
  year INTEGER NOT NULL,
  month INTEGER NOT NULL CHECK (month >= 1 AND month <= 12),
  scans_count INTEGER DEFAULT 0,
  last_reset_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, website_id, year, month)
);

-- Create indexes if not exists
CREATE INDEX IF NOT EXISTS idx_risk_score_history_website_id ON risk_score_history(website_id);
CREATE INDEX IF NOT EXISTS idx_risk_score_history_created_at ON risk_score_history(created_at);
CREATE INDEX IF NOT EXISTS idx_alerts_user_id ON alerts(user_id);
CREATE INDEX IF NOT EXISTS idx_alerts_website_id ON alerts(website_id);
CREATE INDEX IF NOT EXISTS idx_alerts_read ON alerts(read);
CREATE INDEX IF NOT EXISTS idx_alerts_created_at ON alerts(created_at);
CREATE INDEX IF NOT EXISTS idx_scan_quotas_user_id ON scan_quotas(user_id);
CREATE INDEX IF NOT EXISTS idx_scan_quotas_year_month ON scan_quotas(year, month);

-- Update plan values to include 'basic' if needed
UPDATE subscriptions SET plan = 'free' WHERE plan NOT IN ('free', 'basic', 'pro', 'agency', 'enterprise');






