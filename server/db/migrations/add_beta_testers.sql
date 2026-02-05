-- Beta testers: emails that get free Pro access (no Stripe).
-- Add/remove rows to grant or revoke; no app redeploy needed.
-- Store lowercase so lookups are consistent.

CREATE TABLE IF NOT EXISTS beta_testers (
  email TEXT PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE beta_testers IS 'Emails granted free Pro access; add/remove without redeploying.';
