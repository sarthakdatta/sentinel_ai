-- Migration: Enable Row Level Security (RLS) on all public tables
-- NOTE: This migration is Supabase-specific. For Fly.io managed Postgres,
-- we use application-level authentication, so RLS is not needed.
-- This migration is kept for compatibility but RLS is disabled.

-- ============================================================================
-- RLS DISABLED FOR FLY.IO
-- ============================================================================
-- RLS is disabled because:
-- 1. Fly.io managed Postgres doesn't have Supabase's auth schema
-- 2. Authentication is handled at the application level via JWT
-- 3. Access control is enforced in the Express middleware

-- All RLS and policy creation statements are commented out below.
-- If you're using Supabase, uncomment the relevant sections.

-- ============================================================================
-- ENABLE RLS ON ALL TABLES (COMMENTED OUT FOR FLY.IO)
-- ============================================================================
-- ALTER TABLE users ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE websites ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE scans ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE findings ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE laws ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE rules ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE risk_score_history ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE scan_quotas ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE scan_schedules ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE password_reset_tokens ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE email_verification_tokens ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- ALL POLICIES COMMENTED OUT (SUPABASE-SPECIFIC)
-- ============================================================================
-- All CREATE POLICY statements below use Supabase's auth.uid() and auth.role()
-- functions which don't exist in standard PostgreSQL.
-- Uncomment these if you're using Supabase.
