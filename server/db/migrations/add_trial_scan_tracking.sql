-- Migration: Add Trial Scan Tracking
-- Track trial/onboarding scans and user protection state

-- Add trial scan flag to scans table
ALTER TABLE scans 
ADD COLUMN IF NOT EXISTS is_trial_scan BOOLEAN DEFAULT FALSE;

-- Add trial scan tracking to users table
ALTER TABLE users
ADD COLUMN IF NOT EXISTS trial_scan_viewed BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS trial_scan_state VARCHAR(50) DEFAULT 'unprotected' 
  CHECK (trial_scan_state IN ('trial_scan_active', 'trial_scan_viewed', 'unprotected', 'protected', 'subscribed'));

-- Create index for trial scans
CREATE INDEX IF NOT EXISTS idx_scans_is_trial_scan ON scans(is_trial_scan, user_id);

-- Update existing users without trial scan state
UPDATE users 
SET trial_scan_state = 'unprotected' 
WHERE trial_scan_state IS NULL;
