-- Email Events Table
-- Tracks all email events for idempotency, spam prevention, and analytics

CREATE TABLE IF NOT EXISTS email_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email_type VARCHAR(100) NOT NULL,
  -- Email types:
  -- 'welcome_confirmation' - Immediate signup confirmation
  -- 'scan_quota_2_remaining' - 2 scans remaining
  -- 'scan_quota_1_remaining' - 1 scan remaining  
  -- 'scan_quota_5_day_reminder' - 5 days before reset with unused scans
  -- 'scan_quota_24_hour_reminder' - 24 hours before reset with unused scans
  billing_cycle VARCHAR(20), -- e.g., '2026-01' for monthly cycle tracking
  website_id UUID REFERENCES websites(id) ON DELETE SET NULL,
  scan_id UUID REFERENCES scans(id) ON DELETE SET NULL,
  metadata JSONB DEFAULT '{}',
  -- Metadata can include:
  -- scans_remaining, scans_limit, reset_date, website_url, report_url, etc.
  sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  message_id VARCHAR(255), -- From email provider for tracking
  status VARCHAR(50) DEFAULT 'sent', -- sent, failed, bounced, opened, clicked
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- User Email Preferences (for future expansion)
CREATE TABLE IF NOT EXISTS user_email_preferences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE UNIQUE,
  product_emails BOOLEAN DEFAULT TRUE, -- Confirmation, quota alerts
  risk_alerts BOOLEAN DEFAULT TRUE, -- Future: risk-triggered emails
  marketing_emails BOOLEAN DEFAULT FALSE, -- Future: promotional content
  digest_frequency VARCHAR(20) DEFAULT 'immediate', -- immediate, daily, weekly
  timezone VARCHAR(50) DEFAULT 'UTC',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for efficient queries
CREATE INDEX IF NOT EXISTS idx_email_events_user_id ON email_events(user_id);
CREATE INDEX IF NOT EXISTS idx_email_events_email_type ON email_events(email_type);
CREATE INDEX IF NOT EXISTS idx_email_events_billing_cycle ON email_events(billing_cycle);
CREATE INDEX IF NOT EXISTS idx_email_events_sent_at ON email_events(sent_at);
CREATE INDEX IF NOT EXISTS idx_email_events_user_type_cycle ON email_events(user_id, email_type, billing_cycle);

-- Composite index for checking if specific email already sent this cycle
CREATE INDEX IF NOT EXISTS idx_email_events_dedup ON email_events(user_id, email_type, billing_cycle) 
  WHERE billing_cycle IS NOT NULL;

-- Add billing cycle tracking to subscriptions if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'subscriptions' AND column_name = 'current_period_start'
  ) THEN
    ALTER TABLE subscriptions ADD COLUMN current_period_start TIMESTAMP;
  END IF;
END $$;

