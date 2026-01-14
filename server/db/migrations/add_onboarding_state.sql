-- Migration: Add Onboarding State Tracking
-- Track user progress through enhanced onboarding flow

-- Add onboarding columns to users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS onboarding_step INTEGER DEFAULT 1,
ADD COLUMN IF NOT EXISTS onboarding_completed_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS onboarding_data JSONB DEFAULT '{}';

-- Onboarding steps tracking table (for analytics and recovery)
CREATE TABLE IF NOT EXISTS onboarding_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  step INTEGER NOT NULL,
  step_name VARCHAR(50) NOT NULL,
  completed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  data JSONB DEFAULT '{}',
  UNIQUE(user_id, step)
);

-- Index for user lookups
CREATE INDEX IF NOT EXISTS idx_onboarding_progress_user_id ON onboarding_progress(user_id);

-- Onboarding step definitions (for reference):
-- 1: welcome - Initial greeting
-- 2: company_info - Business details and compliance goals
-- 3: first_scan - URL input and initial scan
-- 4: results_tour - Interactive walkthrough of findings
-- 5: setup_alerts - Configure notifications
-- 6: plan_selection - Choose plan based on findings

-- Function to mark onboarding complete when all steps done
CREATE OR REPLACE FUNCTION check_onboarding_complete()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.step >= 6 THEN
    UPDATE users 
    SET onboarding_completed_at = CURRENT_TIMESTAMP,
        onboarding_step = 6
    WHERE id = NEW.user_id AND onboarding_completed_at IS NULL;
  ELSE
    UPDATE users 
    SET onboarding_step = NEW.step
    WHERE id = NEW.user_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update user onboarding status
DROP TRIGGER IF EXISTS onboarding_completion_check ON onboarding_progress;
CREATE TRIGGER onboarding_completion_check
  AFTER INSERT OR UPDATE ON onboarding_progress
  FOR EACH ROW
  EXECUTE FUNCTION check_onboarding_complete();





