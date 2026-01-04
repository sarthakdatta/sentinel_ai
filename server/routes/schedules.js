const express = require('express');
const pool = require('../db/connection');
const { authenticateToken } = require('../middleware/auth');
const scheduler = require('../services/scheduler');
const subscriptionService = require('../services/subscription');
const { validateCreateSchedule, validateUpdateSchedule, validateUuidParam } = require('../middleware/validation');

const router = express.Router();

// Get all schedules for current user
router.get('/', authenticateToken, async (req, res) => {
  try {
    const schedules = await scheduler.getUserSchedules(req.user.id);
    res.json({ schedules });
  } catch (error) {
    console.error('Get schedules error:', error);
    res.status(500).json({ error: 'Failed to get schedules' });
  }
});

// Get schedule for a specific website
router.get('/website/:websiteId', authenticateToken, async (req, res) => {
  try {
    const { websiteId } = req.params;
    
    // Verify website belongs to user
    const websiteResult = await pool.query(
      'SELECT id FROM websites WHERE id = $1 AND user_id = $2',
      [websiteId, req.user.id]
    );
    
    if (websiteResult.rows.length === 0) {
      return res.status(404).json({ error: 'Website not found' });
    }
    
    const schedule = await scheduler.getSchedule(websiteId, req.user.id);
    res.json({ schedule });
  } catch (error) {
    console.error('Get schedule error:', error);
    res.status(500).json({ error: 'Failed to get schedule' });
  }
});

// Create or update a schedule
router.post('/', authenticateToken, validateCreateSchedule, async (req, res) => {
  try {
    const { website_id, frequency, day_of_week, day_of_month, time_of_day, timezone } = req.body;
    
    // Verify website belongs to user
    const websiteResult = await pool.query(
      'SELECT id FROM websites WHERE id = $1 AND user_id = $2',
      [website_id, req.user.id]
    );
    
    if (websiteResult.rows.length === 0) {
      return res.status(404).json({ error: 'Website not found' });
    }
    
    // Check if user's plan supports scheduled scans (Pro+ only)
    const subscription = await subscriptionService.getUserPlan(req.user.id);
    if (subscription.plan === 'free' || subscription.plan === 'basic') {
      return res.status(403).json({ 
        error: 'Scheduled scans require a Pro or higher plan',
        upgrade_required: true,
      });
    }
    
    const schedule = await scheduler.createSchedule(req.user.id, website_id, frequency, {
      dayOfWeek: day_of_week,
      dayOfMonth: day_of_month,
      timeOfDay: time_of_day,
      timezone,
    });
    
    res.status(201).json({ schedule });
  } catch (error) {
    console.error('Create schedule error:', error);
    res.status(500).json({ error: 'Failed to create schedule' });
  }
});

// Update a schedule
router.put('/:id', authenticateToken, validateUuidParam('id'), validateUpdateSchedule, async (req, res) => {
  try {
    const { id } = req.params;
    const { frequency, day_of_week, day_of_month, time_of_day, timezone } = req.body;
    
    // Verify schedule belongs to user
    const scheduleResult = await pool.query(
      'SELECT * FROM scan_schedules WHERE id = $1 AND user_id = $2',
      [id, req.user.id]
    );
    
    if (scheduleResult.rows.length === 0) {
      return res.status(404).json({ error: 'Schedule not found' });
    }
    
    const currentSchedule = scheduleResult.rows[0];
    
    // Update schedule
    const updatedSchedule = await scheduler.createSchedule(
      req.user.id,
      currentSchedule.website_id,
      frequency || currentSchedule.frequency,
      {
        dayOfWeek: day_of_week ?? currentSchedule.day_of_week,
        dayOfMonth: day_of_month ?? currentSchedule.day_of_month,
        timeOfDay: time_of_day || currentSchedule.time_of_day,
        timezone: timezone || currentSchedule.timezone,
      }
    );
    
    res.json({ schedule: updatedSchedule });
  } catch (error) {
    console.error('Update schedule error:', error);
    res.status(500).json({ error: 'Failed to update schedule' });
  }
});

// Enable a schedule
router.post('/:id/enable', authenticateToken, validateUuidParam('id'), async (req, res) => {
  try {
    const { id } = req.params;
    
    const schedule = await scheduler.enableSchedule(id, req.user.id);
    
    if (!schedule) {
      return res.status(404).json({ error: 'Schedule not found' });
    }
    
    res.json({ schedule });
  } catch (error) {
    console.error('Enable schedule error:', error);
    res.status(500).json({ error: 'Failed to enable schedule' });
  }
});

// Disable a schedule
router.post('/:id/disable', authenticateToken, validateUuidParam('id'), async (req, res) => {
  try {
    const { id } = req.params;
    
    const schedule = await scheduler.disableSchedule(id, req.user.id);
    
    if (!schedule) {
      return res.status(404).json({ error: 'Schedule not found' });
    }
    
    res.json({ schedule });
  } catch (error) {
    console.error('Disable schedule error:', error);
    res.status(500).json({ error: 'Failed to disable schedule' });
  }
});

// Delete a schedule
router.delete('/:id', authenticateToken, validateUuidParam('id'), async (req, res) => {
  try {
    const { id } = req.params;
    
    const deleted = await scheduler.deleteSchedule(id, req.user.id);
    
    if (!deleted) {
      return res.status(404).json({ error: 'Schedule not found' });
    }
    
    res.json({ message: 'Schedule deleted' });
  } catch (error) {
    console.error('Delete schedule error:', error);
    res.status(500).json({ error: 'Failed to delete schedule' });
  }
});

module.exports = router;

