-- Migration: Add Webhooks System
-- Supports Slack, Discord, and generic webhook notifications

-- Webhooks table
CREATE TABLE IF NOT EXISTS webhooks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  team_id UUID REFERENCES teams(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  type VARCHAR(20) NOT NULL, -- 'slack', 'discord', 'generic'
  url TEXT NOT NULL,
  secret VARCHAR(255), -- For signing generic webhook payloads
  events TEXT[] NOT NULL DEFAULT ARRAY['scan_complete', 'risk_increase'], 
  -- Possible events: scan_complete, risk_increase, new_violation, risk_decrease, scheduled_scan
  headers JSONB DEFAULT '{}', -- Custom headers for generic webhooks
  enabled BOOLEAN DEFAULT TRUE,
  last_triggered_at TIMESTAMP WITH TIME ZONE,
  failure_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT check_owner CHECK (user_id IS NOT NULL OR team_id IS NOT NULL)
);

-- Webhook delivery log table
CREATE TABLE IF NOT EXISTS webhook_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  webhook_id UUID NOT NULL REFERENCES webhooks(id) ON DELETE CASCADE,
  event_type VARCHAR(50) NOT NULL,
  payload JSONB NOT NULL,
  response_code INTEGER,
  response_body TEXT,
  error_message TEXT,
  duration_ms INTEGER,
  delivered_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  success BOOLEAN DEFAULT FALSE
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_webhooks_user_id ON webhooks(user_id);
CREATE INDEX IF NOT EXISTS idx_webhooks_team_id ON webhooks(team_id);
CREATE INDEX IF NOT EXISTS idx_webhooks_enabled ON webhooks(enabled);
CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_webhook_id ON webhook_deliveries(webhook_id);
CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_delivered_at ON webhook_deliveries(delivered_at);

-- Function to update webhook updated_at timestamp
CREATE OR REPLACE FUNCTION update_webhook_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update timestamp
DROP TRIGGER IF EXISTS webhook_timestamp ON webhooks;
CREATE TRIGGER webhook_timestamp
  BEFORE UPDATE ON webhooks
  FOR EACH ROW
  EXECUTE FUNCTION update_webhook_timestamp();

-- Function to increment webhook failure count
CREATE OR REPLACE FUNCTION increment_webhook_failure()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.success = FALSE THEN
    UPDATE webhooks 
    SET failure_count = failure_count + 1
    WHERE id = NEW.webhook_id;
    
    -- Disable webhook after 10 consecutive failures
    UPDATE webhooks 
    SET enabled = FALSE 
    WHERE id = NEW.webhook_id AND failure_count >= 10;
  ELSE
    -- Reset failure count on success
    UPDATE webhooks 
    SET failure_count = 0, last_triggered_at = CURRENT_TIMESTAMP
    WHERE id = NEW.webhook_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to handle webhook failures
DROP TRIGGER IF EXISTS webhook_failure_handler ON webhook_deliveries;
CREATE TRIGGER webhook_failure_handler
  AFTER INSERT ON webhook_deliveries
  FOR EACH ROW
  EXECUTE FUNCTION increment_webhook_failure();





