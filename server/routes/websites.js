const express = require('express');
const pool = require('../db/connection');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get all websites for current user
router.get('/', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT 
        w.*,
        (SELECT COUNT(*) FROM scans WHERE website_id = w.id) as scan_count,
        (SELECT risk_score FROM scans WHERE website_id = w.id ORDER BY created_at DESC LIMIT 1) as latest_risk_score,
        (SELECT risk_level FROM scans WHERE website_id = w.id ORDER BY created_at DESC LIMIT 1) as latest_risk_level,
        (SELECT created_at FROM scans WHERE website_id = w.id ORDER BY created_at DESC LIMIT 1) as last_scan_at,
        (SELECT enabled FROM scan_schedules WHERE website_id = w.id LIMIT 1) as has_schedule
       FROM websites w
       WHERE w.user_id = $1
       ORDER BY w.created_at DESC`,
      [req.user.id]
    );

    res.json({ websites: result.rows });
  } catch (error) {
    console.error('Get websites error:', error);
    res.status(500).json({ error: 'Failed to get websites' });
  }
});

// Get a specific website with its scans and schedule
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    // Get website
    const websiteResult = await pool.query(
      'SELECT * FROM websites WHERE id = $1 AND user_id = $2',
      [id, req.user.id]
    );

    if (websiteResult.rows.length === 0) {
      return res.status(404).json({ error: 'Website not found' });
    }

    const website = websiteResult.rows[0];

    // Get recent scans
    const scansResult = await pool.query(
      `SELECT id, status, risk_score, risk_level, created_at, completed_at
       FROM scans
       WHERE website_id = $1
       ORDER BY created_at DESC
       LIMIT 20`,
      [id]
    );

    // Get schedule if exists
    const scheduleResult = await pool.query(
      'SELECT * FROM scan_schedules WHERE website_id = $1 AND user_id = $2',
      [id, req.user.id]
    );

    // Get risk score history for trend
    const historyResult = await pool.query(
      `SELECT risk_score, risk_level, created_at
       FROM risk_score_history
       WHERE website_id = $1
       ORDER BY created_at DESC
       LIMIT 10`,
      [id]
    );

    res.json({
      website,
      scans: scansResult.rows,
      schedule: scheduleResult.rows[0] || null,
      risk_history: historyResult.rows,
    });
  } catch (error) {
    console.error('Get website error:', error);
    res.status(500).json({ error: 'Failed to get website' });
  }
});

// Delete a website
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    // Verify website belongs to user
    const websiteResult = await pool.query(
      'SELECT id FROM websites WHERE id = $1 AND user_id = $2',
      [id, req.user.id]
    );

    if (websiteResult.rows.length === 0) {
      return res.status(404).json({ error: 'Website not found' });
    }

    // Delete website (cascades to scans, schedules, etc.)
    await pool.query('DELETE FROM websites WHERE id = $1', [id]);

    res.json({ message: 'Website deleted' });
  } catch (error) {
    console.error('Delete website error:', error);
    res.status(500).json({ error: 'Failed to delete website' });
  }
});

// Update website settings
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { company_location } = req.body;

    // Verify website belongs to user
    const websiteResult = await pool.query(
      'SELECT * FROM websites WHERE id = $1 AND user_id = $2',
      [id, req.user.id]
    );

    if (websiteResult.rows.length === 0) {
      return res.status(404).json({ error: 'Website not found' });
    }

    // Update website
    const result = await pool.query(
      `UPDATE websites 
       SET company_location = COALESCE($1, company_location), updated_at = NOW()
       WHERE id = $2
       RETURNING *`,
      [company_location, id]
    );

    res.json({ website: result.rows[0] });
  } catch (error) {
    console.error('Update website error:', error);
    res.status(500).json({ error: 'Failed to update website' });
  }
});

module.exports = router;






