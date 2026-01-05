-- Migration: Add Teams for Agency Plan
-- Supports multi-user team management for agencies

-- Teams table
CREATE TABLE IF NOT EXISTS teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan VARCHAR(50) DEFAULT 'agency',
  settings JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Team members table
CREATE TABLE IF NOT EXISTS team_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role VARCHAR(20) NOT NULL DEFAULT 'member', -- owner, admin, member
  permissions JSONB DEFAULT '{"view": true, "edit": false, "manage": false}',
  invited_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  joined_at TIMESTAMP WITH TIME ZONE,
  UNIQUE(team_id, user_id)
);

-- Team invites table (for pending invitations)
CREATE TABLE IF NOT EXISTS team_invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'member',
  token VARCHAR(255) NOT NULL UNIQUE,
  invited_by UUID REFERENCES users(id) ON DELETE SET NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Add team_id to websites table for team-owned sites
ALTER TABLE websites 
ADD COLUMN IF NOT EXISTS team_id UUID REFERENCES teams(id) ON DELETE SET NULL;

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_teams_owner_id ON teams(owner_id);
CREATE INDEX IF NOT EXISTS idx_team_members_team_id ON team_members(team_id);
CREATE INDEX IF NOT EXISTS idx_team_members_user_id ON team_members(user_id);
CREATE INDEX IF NOT EXISTS idx_team_invites_email ON team_invites(email);
CREATE INDEX IF NOT EXISTS idx_team_invites_token ON team_invites(token);
CREATE INDEX IF NOT EXISTS idx_websites_team_id ON websites(team_id);

-- Function to auto-create team for agency users (based on subscriptions table)
CREATE OR REPLACE FUNCTION create_team_for_agency_subscription()
RETURNS TRIGGER AS $$
BEGIN
  -- When a subscription upgrades to agency plan, create a team if the user doesn't have one
  IF NEW.plan = 'agency' AND NOT EXISTS (
    SELECT 1 FROM teams WHERE owner_id = NEW.user_id
  ) THEN
    INSERT INTO teams (name, owner_id, plan)
    VALUES (
      (SELECT CONCAT(COALESCE(u.name, 'My'), '''s Team') FROM users u WHERE u.id = NEW.user_id),
      NEW.user_id, 
      'agency'
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to create team on agency subscription
DROP TRIGGER IF EXISTS agency_team_creation ON subscriptions;
CREATE TRIGGER agency_team_creation
  AFTER INSERT OR UPDATE OF plan ON subscriptions
  FOR EACH ROW
  WHEN (NEW.plan = 'agency')
  EXECUTE FUNCTION create_team_for_agency_subscription();
