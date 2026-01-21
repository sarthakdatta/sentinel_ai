-- Migration: Enable Row Level Security (RLS) on all public tables
-- This migration enables RLS and creates appropriate policies for data access

-- ============================================================================
-- ENABLE RLS ON ALL TABLES
-- ============================================================================

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE websites ENABLE ROW LEVEL SECURITY;
ALTER TABLE scans ENABLE ROW LEVEL SECURITY;
ALTER TABLE findings ENABLE ROW LEVEL SECURITY;
ALTER TABLE laws ENABLE ROW LEVEL SECURITY;
ALTER TABLE rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE risk_score_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE scan_quotas ENABLE ROW LEVEL SECURITY;
ALTER TABLE scan_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE password_reset_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_verification_tokens ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- USERS TABLE POLICIES
-- ============================================================================

-- Users can view their own data
CREATE POLICY "Users can view own data" ON users
  FOR SELECT
  USING (auth.uid() = id);

-- Users can update their own data
CREATE POLICY "Users can update own data" ON users
  FOR UPDATE
  USING (auth.uid() = id);

-- Service role can manage all users (for backend operations)
CREATE POLICY "Service role full access to users" ON users
  FOR ALL
  USING (auth.role() = 'service_role');

-- ============================================================================
-- SUBSCRIPTIONS TABLE POLICIES
-- ============================================================================

-- Users can view their own subscription
CREATE POLICY "Users can view own subscription" ON subscriptions
  FOR SELECT
  USING (auth.uid() = user_id);

-- Service role can manage all subscriptions (for Stripe webhooks)
CREATE POLICY "Service role full access to subscriptions" ON subscriptions
  FOR ALL
  USING (auth.role() = 'service_role');

-- ============================================================================
-- WEBSITES TABLE POLICIES
-- ============================================================================

-- Users can view their own websites
CREATE POLICY "Users can view own websites" ON websites
  FOR SELECT
  USING (auth.uid() = user_id);

-- Users can insert their own websites
CREATE POLICY "Users can insert own websites" ON websites
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own websites
CREATE POLICY "Users can update own websites" ON websites
  FOR UPDATE
  USING (auth.uid() = user_id);

-- Users can delete their own websites
CREATE POLICY "Users can delete own websites" ON websites
  FOR DELETE
  USING (auth.uid() = user_id);

-- Service role can manage all websites
CREATE POLICY "Service role full access to websites" ON websites
  FOR ALL
  USING (auth.role() = 'service_role');

-- ============================================================================
-- SCANS TABLE POLICIES
-- ============================================================================

-- Users can view their own scans
CREATE POLICY "Users can view own scans" ON scans
  FOR SELECT
  USING (auth.uid() = user_id);

-- Users can insert scans for their websites
CREATE POLICY "Users can insert own scans" ON scans
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own scans
CREATE POLICY "Users can update own scans" ON scans
  FOR UPDATE
  USING (auth.uid() = user_id);

-- Service role can manage all scans (for scan workers)
CREATE POLICY "Service role full access to scans" ON scans
  FOR ALL
  USING (auth.role() = 'service_role');

-- ============================================================================
-- FINDINGS TABLE POLICIES
-- ============================================================================

-- Users can view findings from their own scans
CREATE POLICY "Users can view own findings" ON findings
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM scans
      WHERE scans.id = findings.scan_id
      AND scans.user_id = auth.uid()
    )
  );

-- Service role can manage all findings (for scan workers)
CREATE POLICY "Service role full access to findings" ON findings
  FOR ALL
  USING (auth.role() = 'service_role');

-- ============================================================================
-- LAWS TABLE POLICIES (Reference data - public read access)
-- ============================================================================

-- Anyone can read laws (public reference data)
CREATE POLICY "Anyone can read laws" ON laws
  FOR SELECT
  USING (true);

-- Only service role can modify laws
CREATE POLICY "Service role full access to laws" ON laws
  FOR ALL
  USING (auth.role() = 'service_role');

-- ============================================================================
-- RULES TABLE POLICIES (Reference data - public read access)
-- ============================================================================

-- Anyone can read rules (public reference data)
CREATE POLICY "Anyone can read rules" ON rules
  FOR SELECT
  USING (true);

-- Only service role can modify rules
CREATE POLICY "Service role full access to rules" ON rules
  FOR ALL
  USING (auth.role() = 'service_role');

-- ============================================================================
-- RISK_SCORE_HISTORY TABLE POLICIES
-- ============================================================================

-- Users can view risk history for their websites
CREATE POLICY "Users can view own risk history" ON risk_score_history
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM websites
      WHERE websites.id = risk_score_history.website_id
      AND websites.user_id = auth.uid()
    )
  );

-- Service role can manage all risk history
CREATE POLICY "Service role full access to risk_score_history" ON risk_score_history
  FOR ALL
  USING (auth.role() = 'service_role');

-- ============================================================================
-- ALERTS TABLE POLICIES
-- ============================================================================

-- Users can view their own alerts
CREATE POLICY "Users can view own alerts" ON alerts
  FOR SELECT
  USING (auth.uid() = user_id);

-- Users can update their own alerts (mark as read)
CREATE POLICY "Users can update own alerts" ON alerts
  FOR UPDATE
  USING (auth.uid() = user_id);

-- Service role can manage all alerts
CREATE POLICY "Service role full access to alerts" ON alerts
  FOR ALL
  USING (auth.role() = 'service_role');

-- ============================================================================
-- SCAN_QUOTAS TABLE POLICIES
-- ============================================================================

-- Users can view their own scan quotas
CREATE POLICY "Users can view own scan quotas" ON scan_quotas
  FOR SELECT
  USING (auth.uid() = user_id);

-- Service role can manage all scan quotas
CREATE POLICY "Service role full access to scan_quotas" ON scan_quotas
  FOR ALL
  USING (auth.role() = 'service_role');

-- ============================================================================
-- SCAN_SCHEDULES TABLE POLICIES
-- ============================================================================

-- Users can view their own scan schedules
CREATE POLICY "Users can view own scan schedules" ON scan_schedules
  FOR SELECT
  USING (auth.uid() = user_id);

-- Users can insert their own scan schedules
CREATE POLICY "Users can insert own scan schedules" ON scan_schedules
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own scan schedules
CREATE POLICY "Users can update own scan schedules" ON scan_schedules
  FOR UPDATE
  USING (auth.uid() = user_id);

-- Users can delete their own scan schedules
CREATE POLICY "Users can delete own scan schedules" ON scan_schedules
  FOR DELETE
  USING (auth.uid() = user_id);

-- Service role can manage all scan schedules
CREATE POLICY "Service role full access to scan_schedules" ON scan_schedules
  FOR ALL
  USING (auth.role() = 'service_role');

-- ============================================================================
-- PASSWORD_RESET_TOKENS TABLE POLICIES
-- ============================================================================

-- Only service role can access password reset tokens (security sensitive)
CREATE POLICY "Service role full access to password_reset_tokens" ON password_reset_tokens
  FOR ALL
  USING (auth.role() = 'service_role');

-- ============================================================================
-- EMAIL_VERIFICATION_TOKENS TABLE POLICIES
-- ============================================================================

-- Only service role can access email verification tokens (security sensitive)
CREATE POLICY "Service role full access to email_verification_tokens" ON email_verification_tokens
  FOR ALL
  USING (auth.role() = 'service_role');
