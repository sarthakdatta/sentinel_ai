-- Migration: Add automated scan tracking
-- Adds is_automated flag to scans table to distinguish automated scans from manual ones

ALTER TABLE scans ADD COLUMN IF NOT EXISTS is_automated BOOLEAN DEFAULT FALSE;

-- Index for efficient querying of automated scans
CREATE INDEX IF NOT EXISTS idx_scans_is_automated ON scans(is_automated) WHERE is_automated = TRUE;

-- Index for auto-scheduler: finding users who need scans
CREATE INDEX IF NOT EXISTS idx_scans_user_automated ON scans(user_id, is_automated, completed_at DESC);
