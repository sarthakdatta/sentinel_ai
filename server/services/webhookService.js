/**
 * Webhook Service
 * Manages webhook creation, delivery, and formatting for Slack/Discord/Generic
 */

const db = require('../db/connection');
const crypto = require('crypto');

class WebhookService {
  /**
   * Create a new webhook
   */
  async createWebhook(data) {
    const { userId, teamId, name, type, url, events, secret, headers } = data;
    
    const result = await db.query(
      `INSERT INTO webhooks (user_id, team_id, name, type, url, events, secret, headers)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [userId, teamId, name, type, url, events, secret, headers ? JSON.stringify(headers) : null]
    );
    
    return result.rows[0];
  }

  /**
   * Get webhooks for a user or team
   */
  async getWebhooks(userId, teamId = null) {
    let query = `SELECT * FROM webhooks WHERE `;
    let params = [];
    
    if (teamId) {
      query += `team_id = $1`;
      params = [teamId];
    } else {
      query += `user_id = $1 AND team_id IS NULL`;
      params = [userId];
    }
    
    query += ` ORDER BY created_at DESC`;
    
    const result = await db.query(query, params);
    return result.rows;
  }

  /**
   * Get webhook by ID
   */
  async getWebhookById(webhookId) {
    const result = await db.query(
      `SELECT * FROM webhooks WHERE id = $1`,
      [webhookId]
    );
    return result.rows[0] || null;
  }

  /**
   * Update webhook
   */
  async updateWebhook(webhookId, updates) {
    const { name, url, events, enabled, headers } = updates;
    
    const result = await db.query(
      `UPDATE webhooks 
       SET name = COALESCE($1, name),
           url = COALESCE($2, url),
           events = COALESCE($3, events),
           enabled = COALESCE($4, enabled),
           headers = COALESCE($5, headers),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $6
       RETURNING *`,
      [name, url, events, enabled, headers ? JSON.stringify(headers) : null, webhookId]
    );
    
    return result.rows[0];
  }

  /**
   * Delete webhook
   */
  async deleteWebhook(webhookId) {
    await db.query(`DELETE FROM webhooks WHERE id = $1`, [webhookId]);
  }

  /**
   * Get webhooks for a specific event
   */
  async getWebhooksForEvent(userId, teamId, eventType) {
    let query = `SELECT * FROM webhooks WHERE enabled = true AND $1 = ANY(events) AND (`;
    let params = [eventType];
    
    if (teamId) {
      query += `team_id = $2)`;
      params.push(teamId);
    } else {
      query += `user_id = $2 AND team_id IS NULL)`;
      params.push(userId);
    }
    
    const result = await db.query(query, params);
    return result.rows;
  }

  /**
   * Trigger webhooks for an event
   */
  async triggerEvent(userId, teamId, eventType, eventData) {
    const webhooks = await this.getWebhooksForEvent(userId, teamId, eventType);
    
    const results = await Promise.allSettled(
      webhooks.map(webhook => this.deliverWebhook(webhook, eventType, eventData))
    );
    
    return results;
  }

  /**
   * Deliver a webhook
   */
  async deliverWebhook(webhook, eventType, eventData) {
    const startTime = Date.now();
    let responseCode = null;
    let responseBody = null;
    let errorMessage = null;
    let success = false;

    try {
      const payload = this.formatPayload(webhook.type, eventType, eventData);
      const headers = this.buildHeaders(webhook, payload);
      
      const response = await fetch(webhook.url, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });
      
      responseCode = response.status;
      responseBody = await response.text();
      success = response.ok;
      
    } catch (error) {
      errorMessage = error.message;
    }

    const duration = Date.now() - startTime;

    // Log delivery
    await this.logDelivery({
      webhookId: webhook.id,
      eventType,
      payload: this.formatPayload(webhook.type, eventType, eventData),
      responseCode,
      responseBody: responseBody?.substring(0, 1000), // Limit stored response
      errorMessage,
      duration,
      success,
    });

    return { webhookId: webhook.id, success, responseCode };
  }

  /**
   * Format payload based on webhook type
   */
  formatPayload(type, eventType, eventData) {
    switch (type) {
      case 'slack':
        return this.formatSlackPayload(eventType, eventData);
      case 'discord':
        return this.formatDiscordPayload(eventType, eventData);
      default:
        return this.formatGenericPayload(eventType, eventData);
    }
  }

  /**
   * Format Slack payload (Block Kit)
   */
  formatSlackPayload(eventType, data) {
    const eventConfigs = {
      scan_complete: {
        color: data.risk_level === 'high' ? '#dc2626' : data.risk_level === 'medium' ? '#f59e0b' : '#10b981',
        title: '🔍 Scan Complete',
        text: `Scan completed for *${data.website}*`,
      },
      risk_increase: {
        color: '#dc2626',
        title: '⚠️ Risk Increase Detected',
        text: `Risk score increased for *${data.website}*`,
      },
      new_violation: {
        color: '#f59e0b',
        title: '🚨 New Violation Found',
        text: `New compliance issue on *${data.website}*`,
      },
      risk_decrease: {
        color: '#10b981',
        title: '✅ Risk Decreased',
        text: `Risk score improved for *${data.website}*`,
      },
    };

    const config = eventConfigs[eventType] || eventConfigs.scan_complete;

    return {
      blocks: [
        {
          type: 'header',
          text: {
            type: 'plain_text',
            text: config.title,
            emoji: true,
          },
        },
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: config.text,
          },
        },
        {
          type: 'section',
          fields: [
            {
              type: 'mrkdwn',
              text: `*Risk Score:*\n${data.risk_score || 0}`,
            },
            {
              type: 'mrkdwn',
              text: `*Issues Found:*\n${data.findings_count || 0}`,
            },
          ],
        },
        data.scan_url ? {
          type: 'actions',
          elements: [
            {
              type: 'button',
              text: {
                type: 'plain_text',
                text: 'View Report',
                emoji: true,
              },
              url: data.scan_url,
            },
          ],
        } : null,
      ].filter(Boolean),
      attachments: [
        {
          color: config.color,
          fallback: config.text,
        },
      ],
    };
  }

  /**
   * Format Discord payload (Embeds)
   */
  formatDiscordPayload(eventType, data) {
    const colors = {
      high: 14370336, // Red
      medium: 16098851, // Orange
      low: 1096065, // Green
    };

    const eventTitles = {
      scan_complete: '🔍 Scan Complete',
      risk_increase: '⚠️ Risk Increase Detected',
      new_violation: '🚨 New Violation Found',
      risk_decrease: '✅ Risk Decreased',
    };

    return {
      embeds: [
        {
          title: eventTitles[eventType] || 'Sentinel Alert',
          description: `Website: **${data.website}**`,
          color: colors[data.risk_level] || colors.medium,
          fields: [
            {
              name: 'Risk Score',
              value: String(data.risk_score || 0),
              inline: true,
            },
            {
              name: 'Issues Found',
              value: String(data.findings_count || 0),
              inline: true,
            },
            {
              name: 'Risk Level',
              value: (data.risk_level || 'unknown').toUpperCase(),
              inline: true,
            },
          ],
          url: data.scan_url,
          timestamp: new Date().toISOString(),
          footer: {
            text: 'Sentinel Compliance Monitor',
          },
        },
      ],
    };
  }

  /**
   * Format generic webhook payload
   */
  formatGenericPayload(eventType, data) {
    return {
      event: eventType,
      timestamp: new Date().toISOString(),
      data: {
        website: data.website,
        website_id: data.website_id,
        scan_id: data.scan_id,
        risk_score: data.risk_score,
        risk_level: data.risk_level,
        findings_count: data.findings_count,
        previous_score: data.previous_score,
        scan_url: data.scan_url,
      },
    };
  }

  /**
   * Build request headers
   */
  buildHeaders(webhook, payload) {
    const headers = {
      'Content-Type': 'application/json',
      'User-Agent': 'Sentinel-Webhook/1.0',
    };

    // Add custom headers
    if (webhook.headers) {
      const customHeaders = typeof webhook.headers === 'string' 
        ? JSON.parse(webhook.headers) 
        : webhook.headers;
      Object.assign(headers, customHeaders);
    }

    // Add signature for generic webhooks with secret
    if (webhook.type === 'generic' && webhook.secret) {
      const signature = crypto
        .createHmac('sha256', webhook.secret)
        .update(JSON.stringify(payload))
        .digest('hex');
      headers['X-Sentinel-Signature'] = signature;
    }

    return headers;
  }

  /**
   * Log webhook delivery
   */
  async logDelivery(delivery) {
    await db.query(
      `INSERT INTO webhook_deliveries 
       (webhook_id, event_type, payload, response_code, response_body, error_message, duration_ms, success)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        delivery.webhookId,
        delivery.eventType,
        JSON.stringify(delivery.payload),
        delivery.responseCode,
        delivery.responseBody,
        delivery.errorMessage,
        delivery.duration,
        delivery.success,
      ]
    );
  }

  /**
   * Get delivery history for a webhook
   */
  async getDeliveryHistory(webhookId, limit = 50) {
    const result = await db.query(
      `SELECT * FROM webhook_deliveries 
       WHERE webhook_id = $1 
       ORDER BY delivered_at DESC 
       LIMIT $2`,
      [webhookId, limit]
    );
    return result.rows;
  }

  /**
   * Test webhook (sends a test payload)
   */
  async testWebhook(webhookId) {
    const webhook = await this.getWebhookById(webhookId);
    if (!webhook) {
      throw new Error('Webhook not found');
    }

    const testData = {
      website: 'example.com',
      website_id: 'test-id',
      scan_id: 'test-scan-id',
      risk_score: 25,
      risk_level: 'medium',
      findings_count: 5,
      previous_score: 30,
      scan_url: 'https://sentinel.example.com/scan/test',
    };

    return this.deliverWebhook(webhook, 'scan_complete', testData);
  }

  /**
   * Re-enable a disabled webhook
   */
  async reEnableWebhook(webhookId) {
    const result = await db.query(
      `UPDATE webhooks 
       SET enabled = true, failure_count = 0, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING *`,
      [webhookId]
    );
    return result.rows[0];
  }
}

module.exports = new WebhookService();





