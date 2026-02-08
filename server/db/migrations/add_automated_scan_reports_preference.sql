-- Add user preference for automated scans with email reports
-- When TRUE (default), user receives automated scans and report emails per their plan.
-- When FALSE, no automated scans are run and no scan report emails are sent.

-- Add column to user_email_preferences if table exists
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_email_preferences') THEN
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_name = 'user_email_preferences' AND column_name = 'automated_scan_reports'
    ) THEN
      ALTER TABLE user_email_preferences
        ADD COLUMN automated_scan_reports BOOLEAN DEFAULT TRUE;
      COMMENT ON COLUMN user_email_preferences.automated_scan_reports IS
        'If true, user gets automated scans and email reports per plan; if false, opt-out';
    END IF;
  END IF;
END $$;
