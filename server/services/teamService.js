/**
 * Team Service
 * Business logic for team management (Agency plan feature)
 */

const db = require('../db/connection');
const crypto = require('crypto');

class TeamService {
  /**
   * Create a new team
   */
  async createTeam(ownerId, name) {
    const result = await db.query(
      `INSERT INTO teams (name, owner_id, plan) 
       VALUES ($1, $2, 'agency')
       RETURNING *`,
      [name, ownerId]
    );
    
    const team = result.rows[0];
    
    // Add owner as a team member
    await db.query(
      `INSERT INTO team_members (team_id, user_id, role, joined_at)
       VALUES ($1, $2, 'owner', CURRENT_TIMESTAMP)`,
      [team.id, ownerId]
    );
    
    return team;
  }

  /**
   * Get team by ID
   */
  async getTeamById(teamId) {
    const result = await db.query(
      `SELECT * FROM teams WHERE id = $1`,
      [teamId]
    );
    return result.rows[0] || null;
  }

  /**
   * Get teams for a user (as owner or member)
   */
  async getUserTeams(userId) {
    const result = await db.query(
      `SELECT t.*, tm.role as user_role,
              (SELECT COUNT(*) FROM team_members WHERE team_id = t.id) as member_count,
              (SELECT COUNT(*) FROM websites WHERE team_id = t.id) as website_count
       FROM teams t
       JOIN team_members tm ON t.id = tm.team_id
       WHERE tm.user_id = $1
       ORDER BY t.created_at DESC`,
      [userId]
    );
    return result.rows;
  }

  /**
   * Get team owned by user
   */
  async getOwnedTeam(userId) {
    const result = await db.query(
      `SELECT * FROM teams WHERE owner_id = $1`,
      [userId]
    );
    return result.rows[0] || null;
  }

  /**
   * Update team
   */
  async updateTeam(teamId, updates) {
    const { name, settings } = updates;
    const result = await db.query(
      `UPDATE teams 
       SET name = COALESCE($1, name),
           settings = COALESCE($2, settings),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $3
       RETURNING *`,
      [name, settings ? JSON.stringify(settings) : null, teamId]
    );
    return result.rows[0];
  }

  /**
   * Delete team
   */
  async deleteTeam(teamId) {
    await db.query(`DELETE FROM teams WHERE id = $1`, [teamId]);
  }

  /**
   * Get team members
   */
  async getTeamMembers(teamId) {
    const result = await db.query(
      `SELECT tm.*, u.email, u.name as user_name
       FROM team_members tm
       JOIN users u ON tm.user_id = u.id
       WHERE tm.team_id = $1
       ORDER BY tm.role = 'owner' DESC, tm.joined_at ASC`,
      [teamId]
    );
    return result.rows;
  }

  /**
   * Add team member
   */
  async addTeamMember(teamId, userId, role = 'member') {
    const result = await db.query(
      `INSERT INTO team_members (team_id, user_id, role, joined_at)
       VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
       ON CONFLICT (team_id, user_id) DO UPDATE SET role = $3
       RETURNING *`,
      [teamId, userId, role]
    );
    return result.rows[0];
  }

  /**
   * Remove team member
   */
  async removeTeamMember(teamId, userId) {
    await db.query(
      `DELETE FROM team_members WHERE team_id = $1 AND user_id = $2 AND role != 'owner'`,
      [teamId, userId]
    );
  }

  /**
   * Update team member role
   */
  async updateMemberRole(teamId, userId, role) {
    const result = await db.query(
      `UPDATE team_members 
       SET role = $1
       WHERE team_id = $2 AND user_id = $3 AND role != 'owner'
       RETURNING *`,
      [role, teamId, userId]
    );
    return result.rows[0];
  }

  /**
   * Create team invite
   */
  async createInvite(teamId, email, role, invitedBy) {
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
    
    const result = await db.query(
      `INSERT INTO team_invites (team_id, email, role, token, invited_by, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [teamId, email.toLowerCase(), role, token, invitedBy, expiresAt]
    );
    return result.rows[0];
  }

  /**
   * Get pending invites for a team
   */
  async getTeamInvites(teamId) {
    const result = await db.query(
      `SELECT ti.*, u.name as invited_by_name
       FROM team_invites ti
       LEFT JOIN users u ON ti.invited_by = u.id
       WHERE ti.team_id = $1 AND ti.expires_at > CURRENT_TIMESTAMP
       ORDER BY ti.created_at DESC`,
      [teamId]
    );
    return result.rows;
  }

  /**
   * Get invite by token
   */
  async getInviteByToken(token) {
    const result = await db.query(
      `SELECT ti.*, t.name as team_name
       FROM team_invites ti
       JOIN teams t ON ti.team_id = t.id
       WHERE ti.token = $1 AND ti.expires_at > CURRENT_TIMESTAMP`,
      [token]
    );
    return result.rows[0] || null;
  }

  /**
   * Accept team invite
   */
  async acceptInvite(token, userId) {
    const invite = await this.getInviteByToken(token);
    if (!invite) {
      throw new Error('Invalid or expired invite');
    }
    
    // Add user as team member
    await this.addTeamMember(invite.team_id, userId, invite.role);
    
    // Delete the invite
    await db.query(`DELETE FROM team_invites WHERE id = $1`, [invite.id]);
    
    return invite;
  }

  /**
   * Delete invite
   */
  async deleteInvite(inviteId) {
    await db.query(`DELETE FROM team_invites WHERE id = $1`, [inviteId]);
  }

  /**
   * Check if user is team member
   */
  async isTeamMember(teamId, userId) {
    const result = await db.query(
      `SELECT id FROM team_members WHERE team_id = $1 AND user_id = $2`,
      [teamId, userId]
    );
    return result.rows.length > 0;
  }

  /**
   * Check if user is team owner or admin
   */
  async canManageTeam(teamId, userId) {
    const result = await db.query(
      `SELECT role FROM team_members WHERE team_id = $1 AND user_id = $2`,
      [teamId, userId]
    );
    const member = result.rows[0];
    return member && ['owner', 'admin'].includes(member.role);
  }

  /**
   * Get team websites
   */
  async getTeamWebsites(teamId) {
    const result = await db.query(
      `SELECT w.*, 
              (SELECT COUNT(*) FROM scans WHERE website_id = w.id) as scan_count,
              (SELECT risk_score FROM scans WHERE website_id = w.id ORDER BY created_at DESC LIMIT 1) as latest_risk_score
       FROM websites w
       WHERE w.team_id = $1
       ORDER BY w.created_at DESC`,
      [teamId]
    );
    return result.rows;
  }

  /**
   * Assign website to team
   */
  async assignWebsiteToTeam(websiteId, teamId) {
    const result = await db.query(
      `UPDATE websites SET team_id = $1 WHERE id = $2 RETURNING *`,
      [teamId, websiteId]
    );
    return result.rows[0];
  }

  /**
   * Unassign website from team
   */
  async unassignWebsiteFromTeam(websiteId) {
    const result = await db.query(
      `UPDATE websites SET team_id = NULL WHERE id = $1 RETURNING *`,
      [websiteId]
    );
    return result.rows[0];
  }
}

module.exports = new TeamService();





