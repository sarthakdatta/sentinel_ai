/**
 * Webhooks Routes
 * API endpoints for webhook management
 */

const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const webhookService = require('../services/webhookService');
const crypto = require('crypto');

// All routes require authentication
router.use(authenticateToken);

/**
 * GET /api/webhooks
 * Get user's webhooks
 */
router.get('/', async (req, res) => {
  try {
    const { team_id } = req.query;
    const webhooks = await webhookService.getWebhooks(req.user.id, team_id);
    res.json({ webhooks });
  } catch (error) {
    console.error('Error fetching webhooks:', error);
    res.status(500).json({ error: 'Failed to fetch webhooks' });
  }
});

/**
 * POST /api/webhooks
 * Create a new webhook
 */
router.post('/', async (req, res) => {
  try {
    const { name, type, url, events, team_id, headers } = req.body;

    // Validate required fields
    if (!name || !type || !url || !events || events.length === 0) {
      return res.status(400).json({ 
        error: 'Name, type, URL, and at least one event are required' 
      });
    }

    // Validate type
    if (!['slack', 'discord', 'generic'].includes(type)) {
      return res.status(400).json({ error: 'Invalid webhook type' });
    }

    // Validate URL
    try {
      new URL(url);
    } catch {
      return res.status(400).json({ error: 'Invalid webhook URL' });
    }

    // Validate events
    const validEvents = ['scan_complete', 'risk_increase', 'new_violation', 'risk_decrease', 'scheduled_scan'];
    if (!events.every(e => validEvents.includes(e))) {
      return res.status(400).json({ error: 'Invalid event type' });
    }

    // Generate secret for generic webhooks
    const secret = type === 'generic' ? crypto.randomBytes(32).toString('hex') : null;

    const webhook = await webhookService.createWebhook({
      userId: req.user.id,
      teamId: team_id || null,
      name,
      type,
      url,
      events,
      secret,
      headers,
    });

    res.status(201).json({ webhook });
  } catch (error) {
    console.error('Error creating webhook:', error);
    res.status(500).json({ error: 'Failed to create webhook' });
  }
});

/**
 * GET /api/webhooks/:id
 * Get webhook details
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const webhook = await webhookService.getWebhookById(id);
    if (!webhook) {
      return res.status(404).json({ error: 'Webhook not found' });
    }

    // Verify ownership
    if (webhook.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    res.json({ webhook });
  } catch (error) {
    console.error('Error fetching webhook:', error);
    res.status(500).json({ error: 'Failed to fetch webhook' });
  }
});

/**
 * PUT /api/webhooks/:id
 * Update webhook
 */
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, url, events, enabled, headers } = req.body;

    const webhook = await webhookService.getWebhookById(id);
    if (!webhook) {
      return res.status(404).json({ error: 'Webhook not found' });
    }

    if (webhook.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    // Validate URL if provided
    if (url) {
      try {
        new URL(url);
      } catch {
        return res.status(400).json({ error: 'Invalid webhook URL' });
      }
    }

    // Validate events if provided
    if (events) {
      const validEvents = ['scan_complete', 'risk_increase', 'new_violation', 'risk_decrease', 'scheduled_scan'];
      if (!events.every(e => validEvents.includes(e))) {
        return res.status(400).json({ error: 'Invalid event type' });
      }
    }

    const updated = await webhookService.updateWebhook(id, { name, url, events, enabled, headers });
    res.json({ webhook: updated });
  } catch (error) {
    console.error('Error updating webhook:', error);
    res.status(500).json({ error: 'Failed to update webhook' });
  }
});

/**
 * DELETE /api/webhooks/:id
 * Delete webhook
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const webhook = await webhookService.getWebhookById(id);
    if (!webhook) {
      return res.status(404).json({ error: 'Webhook not found' });
    }

    if (webhook.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    await webhookService.deleteWebhook(id);
    res.json({ message: 'Webhook deleted' });
  } catch (error) {
    console.error('Error deleting webhook:', error);
    res.status(500).json({ error: 'Failed to delete webhook' });
  }
});

/**
 * POST /api/webhooks/:id/test
 * Test webhook delivery
 */
router.post('/:id/test', async (req, res) => {
  try {
    const { id } = req.params;

    const webhook = await webhookService.getWebhookById(id);
    if (!webhook) {
      return res.status(404).json({ error: 'Webhook not found' });
    }

    if (webhook.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const result = await webhookService.testWebhook(id);
    res.json({ 
      success: result.success,
      response_code: result.responseCode,
      message: result.success ? 'Test webhook delivered successfully' : 'Test webhook delivery failed',
    });
  } catch (error) {
    console.error('Error testing webhook:', error);
    res.status(500).json({ error: 'Failed to test webhook' });
  }
});

/**
 * GET /api/webhooks/:id/deliveries
 * Get webhook delivery history
 */
router.get('/:id/deliveries', async (req, res) => {
  try {
    const { id } = req.params;
    const { limit = 50 } = req.query;

    const webhook = await webhookService.getWebhookById(id);
    if (!webhook) {
      return res.status(404).json({ error: 'Webhook not found' });
    }

    if (webhook.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const deliveries = await webhookService.getDeliveryHistory(id, parseInt(limit));
    res.json({ deliveries });
  } catch (error) {
    console.error('Error fetching deliveries:', error);
    res.status(500).json({ error: 'Failed to fetch delivery history' });
  }
});

/**
 * POST /api/webhooks/:id/re-enable
 * Re-enable a disabled webhook
 */
router.post('/:id/re-enable', async (req, res) => {
  try {
    const { id } = req.params;

    const webhook = await webhookService.getWebhookById(id);
    if (!webhook) {
      return res.status(404).json({ error: 'Webhook not found' });
    }

    if (webhook.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const updated = await webhookService.reEnableWebhook(id);
    res.json({ webhook: updated });
  } catch (error) {
    console.error('Error re-enabling webhook:', error);
    res.status(500).json({ error: 'Failed to re-enable webhook' });
  }
});

module.exports = router;





