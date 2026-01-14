/**
 * Teams Routes
 * API endpoints for team management (Agency plan feature)
 */

const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const teamService = require('../services/teamService');
const emailService = require('../services/emailService');

// All routes require authentication
router.use(authenticateToken);

/**
 * GET /api/teams
 * Get user's teams
 */
router.get('/', async (req, res) => {
  try {
    const teams = await teamService.getUserTeams(req.user.id);
    res.json({ teams });
  } catch (error) {
    console.error('Error fetching teams:', error);
    res.status(500).json({ error: 'Failed to fetch teams' });
  }
});

/**
 * POST /api/teams
 * Create a new team (requires agency plan)
 */
router.post('/', async (req, res) => {
  try {
    // Check if user has agency plan
    if (req.user.plan !== 'agency' && req.user.plan !== 'enterprise') {
      return res.status(403).json({ 
        error: 'Team management requires an Agency or Enterprise plan' 
      });
    }

    // Check if user already has a team
    const existingTeam = await teamService.getOwnedTeam(req.user.id);
    if (existingTeam) {
      return res.status(400).json({ error: 'You already have a team' });
    }

    const { name } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Team name is required' });
    }

    const team = await teamService.createTeam(req.user.id, name);
    res.status(201).json({ team });
  } catch (error) {
    console.error('Error creating team:', error);
    res.status(500).json({ error: 'Failed to create team' });
  }
});

/**
 * GET /api/teams/:id
 * Get team details
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if user is a member
    const isMember = await teamService.isTeamMember(id, req.user.id);
    if (!isMember) {
      return res.status(403).json({ error: 'Not a member of this team' });
    }

    const team = await teamService.getTeamById(id);
    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }

    const members = await teamService.getTeamMembers(id);
    const websites = await teamService.getTeamWebsites(id);
    const invites = await teamService.getTeamInvites(id);

    res.json({ team, members, websites, invites });
  } catch (error) {
    console.error('Error fetching team:', error);
    res.status(500).json({ error: 'Failed to fetch team' });
  }
});

/**
 * PUT /api/teams/:id
 * Update team
 */
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const canManage = await teamService.canManageTeam(id, req.user.id);
    if (!canManage) {
      return res.status(403).json({ error: 'Not authorized to manage this team' });
    }

    const { name, settings } = req.body;
    const team = await teamService.updateTeam(id, { name, settings });
    
    res.json({ team });
  } catch (error) {
    console.error('Error updating team:', error);
    res.status(500).json({ error: 'Failed to update team' });
  }
});

/**
 * DELETE /api/teams/:id
 * Delete team
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const team = await teamService.getTeamById(id);
    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }

    if (team.owner_id !== req.user.id) {
      return res.status(403).json({ error: 'Only the owner can delete the team' });
    }

    await teamService.deleteTeam(id);
    res.json({ message: 'Team deleted' });
  } catch (error) {
    console.error('Error deleting team:', error);
    res.status(500).json({ error: 'Failed to delete team' });
  }
});

/**
 * GET /api/teams/:id/members
 * Get team members
 */
router.get('/:id/members', async (req, res) => {
  try {
    const { id } = req.params;
    
    const isMember = await teamService.isTeamMember(id, req.user.id);
    if (!isMember) {
      return res.status(403).json({ error: 'Not a member of this team' });
    }

    const members = await teamService.getTeamMembers(id);
    res.json({ members });
  } catch (error) {
    console.error('Error fetching members:', error);
    res.status(500).json({ error: 'Failed to fetch members' });
  }
});

/**
 * POST /api/teams/:id/invites
 * Invite a user to the team
 */
router.post('/:id/invites', async (req, res) => {
  try {
    const { id } = req.params;
    const { email, role = 'member' } = req.body;

    const canManage = await teamService.canManageTeam(id, req.user.id);
    if (!canManage) {
      return res.status(403).json({ error: 'Not authorized to invite members' });
    }

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const team = await teamService.getTeamById(id);
    const invite = await teamService.createInvite(id, email, role, req.user.id);

    // Send invite email
    try {
      const inviteUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard/team/invite?token=${invite.token}`;
      await emailService.sendEmail({
        to: email,
        subject: `You've been invited to join ${team.name} on Sentinel`,
        html: `
          <h2>Team Invitation</h2>
          <p>You've been invited to join <strong>${team.name}</strong> on Sentinel.</p>
          <p><a href="${inviteUrl}" style="background: #10B981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; display: inline-block;">Accept Invitation</a></p>
          <p>This invitation expires in 7 days.</p>
        `,
      });
    } catch (emailError) {
      console.error('Failed to send invite email:', emailError);
      // Don't fail the request if email fails
    }

    res.status(201).json({ invite });
  } catch (error) {
    console.error('Error creating invite:', error);
    res.status(500).json({ error: 'Failed to create invite' });
  }
});

/**
 * DELETE /api/teams/:id/invites/:inviteId
 * Cancel an invite
 */
router.delete('/:id/invites/:inviteId', async (req, res) => {
  try {
    const { id, inviteId } = req.params;

    const canManage = await teamService.canManageTeam(id, req.user.id);
    if (!canManage) {
      return res.status(403).json({ error: 'Not authorized to manage invites' });
    }

    await teamService.deleteInvite(inviteId);
    res.json({ message: 'Invite cancelled' });
  } catch (error) {
    console.error('Error deleting invite:', error);
    res.status(500).json({ error: 'Failed to delete invite' });
  }
});

/**
 * POST /api/teams/invites/:token/accept
 * Accept a team invite
 */
router.post('/invites/:token/accept', async (req, res) => {
  try {
    const { token } = req.params;
    
    const result = await teamService.acceptInvite(token, req.user.id);
    res.json({ message: 'Invite accepted', team_id: result.team_id });
  } catch (error) {
    console.error('Error accepting invite:', error);
    res.status(400).json({ error: error.message || 'Failed to accept invite' });
  }
});

/**
 * GET /api/teams/invites/:token
 * Get invite details (for invite page)
 */
router.get('/invites/:token', async (req, res) => {
  try {
    const { token } = req.params;
    
    const invite = await teamService.getInviteByToken(token);
    if (!invite) {
      return res.status(404).json({ error: 'Invalid or expired invite' });
    }

    res.json({ 
      invite: {
        email: invite.email,
        role: invite.role,
        team_name: invite.team_name,
        expires_at: invite.expires_at,
      }
    });
  } catch (error) {
    console.error('Error fetching invite:', error);
    res.status(500).json({ error: 'Failed to fetch invite' });
  }
});

/**
 * DELETE /api/teams/:id/members/:userId
 * Remove a team member
 */
router.delete('/:id/members/:userId', async (req, res) => {
  try {
    const { id, userId } = req.params;

    const canManage = await teamService.canManageTeam(id, req.user.id);
    if (!canManage) {
      return res.status(403).json({ error: 'Not authorized to remove members' });
    }

    await teamService.removeTeamMember(id, userId);
    res.json({ message: 'Member removed' });
  } catch (error) {
    console.error('Error removing member:', error);
    res.status(500).json({ error: 'Failed to remove member' });
  }
});

/**
 * PUT /api/teams/:id/members/:userId
 * Update member role
 */
router.put('/:id/members/:userId', async (req, res) => {
  try {
    const { id, userId } = req.params;
    const { role } = req.body;

    const canManage = await teamService.canManageTeam(id, req.user.id);
    if (!canManage) {
      return res.status(403).json({ error: 'Not authorized to update members' });
    }

    if (!['admin', 'member'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }

    const member = await teamService.updateMemberRole(id, userId, role);
    res.json({ member });
  } catch (error) {
    console.error('Error updating member:', error);
    res.status(500).json({ error: 'Failed to update member' });
  }
});

/**
 * POST /api/teams/:id/websites
 * Assign a website to the team
 */
router.post('/:id/websites', async (req, res) => {
  try {
    const { id } = req.params;
    const { website_id } = req.body;

    const canManage = await teamService.canManageTeam(id, req.user.id);
    if (!canManage) {
      return res.status(403).json({ error: 'Not authorized to manage websites' });
    }

    const website = await teamService.assignWebsiteToTeam(website_id, id);
    res.json({ website });
  } catch (error) {
    console.error('Error assigning website:', error);
    res.status(500).json({ error: 'Failed to assign website' });
  }
});

/**
 * DELETE /api/teams/:id/websites/:websiteId
 * Unassign a website from the team
 */
router.delete('/:id/websites/:websiteId', async (req, res) => {
  try {
    const { id, websiteId } = req.params;

    const canManage = await teamService.canManageTeam(id, req.user.id);
    if (!canManage) {
      return res.status(403).json({ error: 'Not authorized to manage websites' });
    }

    const website = await teamService.unassignWebsiteFromTeam(websiteId);
    res.json({ website });
  } catch (error) {
    console.error('Error unassigning website:', error);
    res.status(500).json({ error: 'Failed to unassign website' });
  }
});

module.exports = router;





