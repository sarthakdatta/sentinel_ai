const express = require('express');
const pool = require('../db/connection');
const { authenticateToken } = require('../middleware/auth');
const alertsService = require('../services/alerts');

const router = express.Router();

/**
 * Get unread alerts for user
 */
router.get('/', authenticateToken, async (req, res) => {
  try {
    const alerts = await alertsService.getUnreadAlerts(req.user.id);
    res.json({ alerts });
  } catch (error) {
    console.error('Get alerts error:', error);
    res.status(500).json({ error: 'Failed to get alerts' });
  }
});

/**
 * Mark alert as read
 */
router.post('/:id/read', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    await alertsService.markAlertRead(id, req.user.id);
    res.json({ message: 'Alert marked as read' });
  } catch (error) {
    console.error('Mark alert read error:', error);
    res.status(500).json({ error: 'Failed to mark alert as read' });
  }
});

/**
 * Mark all alerts as read
 */
router.post('/read-all', authenticateToken, async (req, res) => {
  try {
    await alertsService.markAllAlertsRead(req.user.id);
    res.json({ message: 'All alerts marked as read' });
  } catch (error) {
    console.error('Mark all alerts read error:', error);
    res.status(500).json({ error: 'Failed to mark all alerts as read' });
  }
});

module.exports = router;






