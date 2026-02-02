# Email Notification System

This document describes Sentinel's event-driven email notification system for product-triggered communications.

## Overview

The email system sends contextual, product-driven notifications that:
- Welcome and activate new users
- Create urgency around unused scan quotas
- Drive product engagement through timely reminders

This is **not** a marketing drip campaign—it's a product notification system that makes Sentinel feel like it's actively monitoring usage and guiding users.

## Email Types

### 1. Welcome Confirmation (Activation)

**Trigger:** User signs up (via email/password or Google OAuth)

**Behavior:**
- Sent immediately upon registration
- Checks if user had any prior scans (from anonymous usage)
- Personalizes content based on user state

**Content:**
- Account confirmation
- Introduction to Sentinel's capabilities
- If prior scan exists: Link to their latest report
- If no prior scan: CTA to run first scan

### 2. Detailed Scan Report (Paid Plans Only)

**Trigger:** Scan completes for users on Basic, Pro, or Agency plans

**Behavior:**
- Sent automatically when scan finishes
- Only for paid subscribers (not free or trial scans)
- Includes full PDF report as attachment

**Content:**
- Executive summary with risk score
- All pages scanned during the assessment
- Privacy risk indicators with specific page locations
- Accessibility risk indicators with specific page locations
- Detailed findings organized by applicable laws
- Remediation checklist prioritized by severity
- Link to view report online
- Professional branding from sentinel-agency.com

### 3. Scan Quota Urgency Emails (Paid Users Only)

These are **event-based, not generic drips**. They're triggered based on actual usage patterns.

| Type | Trigger | Purpose |
|------|---------|---------|
| `scan_quota_2_remaining` | `scans_remaining == 2` | Early warning |
| `scan_quota_1_remaining` | `scans_remaining == 1` | High urgency |
| `scan_quota_5_day_reminder` | 5 days before reset, unused scans | Prevent waste |
| `scan_quota_24_hour_reminder` | 24 hours before reset, unused scans | Final reminder |

**Rules:**
- Only paid plans (Basic, Pro, Agency) receive quota emails
- Each email type sent **once per billing cycle**
- **48-hour cooldown** between any quota emails
- Never sent if `scans_remaining == 0`

**Content includes:**
- User's current quota usage (visual meter)
- Their websites with scan suggestions
- Ideas for using remaining scans
- Reset date clearly displayed
- Upgrade hint for Basic users

## Architecture

### Data Model

```sql
-- Email event tracking (prevents duplicates, enables analytics)
email_events
├── id UUID PRIMARY KEY
├── user_id UUID → users(id)
├── email_type VARCHAR(100)
├── billing_cycle VARCHAR(20)  -- e.g., '2026-01'
├── website_id UUID (optional)
├── scan_id UUID (optional)
├── metadata JSONB
├── sent_at TIMESTAMP
├── message_id VARCHAR(255)   -- From email provider
└── status VARCHAR(50)        -- sent, failed, bounced, etc.

-- User preferences (future expansion)
user_email_preferences
├── user_id UUID → users(id) UNIQUE
├── product_emails BOOLEAN DEFAULT TRUE
├── risk_alerts BOOLEAN DEFAULT TRUE
├── marketing_emails BOOLEAN DEFAULT FALSE
├── digest_frequency VARCHAR(20)
└── timezone VARCHAR(50)
```

### Decision Engine

```
┌─────────────────────────────────────────────────────────┐
│                    Email Event Service                   │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  triggerWelcomeEmail(userId, options)                   │
│  ├── Check idempotency (already sent?)                  │
│  ├── Get user info                                      │
│  ├── Check for prior scans                              │
│  └── Send personalized welcome                          │
│                                                         │
│  evaluateQuotaEmails(userId)                            │
│  ├── Get scan usage (used, limit, remaining)            │
│  ├── Skip if free plan                                  │
│  ├── Skip if scans_remaining == 0                       │
│  ├── Check 48-hour cooldown                             │
│  ├── Evaluate triggers (priority order):                │
│  │   1. scans_remaining == 2                            │
│  │   2. scans_remaining == 1                            │
│  │   3. 5 days before reset + unused                    │
│  │   4. 24 hours before reset + unused                  │
│  ├── Check if already sent this cycle                   │
│  └── Send if conditions met                             │
│                                                         │
│  processAllUserEmails()                                 │
│  └── Background job: iterate all paid users             │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### Integration Points

1. **User Registration** (`server/routes/auth.js`)
   - Triggers `triggerWelcomeEmail()` on signup
   - Works for both password and OAuth registration

2. **Scan Completion** (`server/routes/scans.js`)
   - **Paid users (Basic/Pro/Agency)**: Automatically sends full report email with PDF
   - **Trial scans**: Sends teaser email with upgrade CTA
   - Triggers `evaluateQuotaEmails()` after each scan
   - Catches "2 remaining" and "1 remaining" states immediately

3. **Background Job** (`server/workers/emailWorker.js`)
   - Runs at 9 AM and 5 PM UTC
   - Catches time-based triggers (5-day, 24-hour reminders)
   - Can be run as embedded scheduler or standalone worker

## Usage

### Running the Email Worker

**Option 1: Embedded in main server**
```bash
# Set environment variable
ENABLE_EMAIL_SCHEDULER=true

# Start server
npm start
```

**Option 2: Standalone worker process (recommended for production)**
```bash
node server/workers/emailWorker.js
```

### Running the Migration

```bash
node server/db/migrate_email_events.js
```

### Manual Testing

```javascript
const emailEventService = require('./server/services/emailEventService');

// Trigger welcome email for a user
await emailEventService.triggerWelcomeEmail('user-uuid-here');

// Evaluate quota emails for a user
await emailEventService.evaluateQuotaEmails('user-uuid-here');

// Get user's email history
const history = await emailEventService.getUserEmailHistory('user-uuid-here');

// Get email stats
const stats = await emailEventService.getEmailStats(30); // Last 30 days
```

## Extending the System

### Adding New Email Triggers

1. Add new type to `EMAIL_TYPES` in `emailEventService.js`
2. Create trigger function following the pattern
3. Add email template in `emailService.js`
4. Hook into appropriate route/worker

Example for future risk alerts:

```javascript
// In emailEventService.js
const EMAIL_TYPES = {
  // ... existing types
  RISK_INCREASE_ALERT: 'risk_increase_alert',
  NEW_HIGH_SEVERITY: 'new_high_severity',
};

async function triggerRiskAlert(userId, websiteId, options) {
  // Check idempotency
  // Check user preferences
  // Build context
  // Send email
  // Log event
}
```

### Integrating Different Email Providers

The system uses nodemailer which supports:
- **SMTP** (Gmail, SendGrid SMTP, Amazon SES SMTP)
- **Transactional providers** (configure via SMTP relay):
  - Postmark: `smtp.postmarkapp.com`
  - SendGrid: `smtp.sendgrid.net`
  - Resend: `smtp.resend.com`
  - Mailgun: `smtp.mailgun.org`

For direct API integration (better deliverability tracking):

```javascript
// In emailService.js, add provider-specific methods
async sendViaPostmark(mailOptions) {
  const client = new postmark.ServerClient(process.env.POSTMARK_API_KEY);
  return client.sendEmail({
    From: mailOptions.from,
    To: mailOptions.to,
    Subject: mailOptions.subject,
    HtmlBody: mailOptions.html,
    MessageStream: 'outbound',
  });
}
```

## Monitoring & Debugging

### Email Event Logs

```sql
-- Recent emails for a user
SELECT * FROM email_events 
WHERE user_id = 'uuid' 
ORDER BY sent_at DESC 
LIMIT 20;

-- Email volume by type (last 30 days)
SELECT email_type, COUNT(*) as count
FROM email_events
WHERE sent_at >= NOW() - INTERVAL '30 days'
GROUP BY email_type;

-- Failed emails
SELECT * FROM email_events
WHERE status = 'failed'
ORDER BY sent_at DESC;
```

### Health Checks

The email worker logs stats every 30 minutes:
```
📧 Email worker health check - Active jobs: 2
```

Daily job completion logs:
```
📧 Daily email job complete: 150 users processed, 12 emails sent, 0 errors. Duration: 2341ms
```

## Best Practices

1. **Idempotency**: Every email trigger checks if already sent
2. **Rate Limiting**: 48-hour cooldown prevents spam
3. **Graceful Failures**: Email failures don't block core operations
4. **Logging**: Every email event is logged with metadata
5. **Testing**: Use `messageId: 'logged-to-console'` in development

## Future Enhancements

- [ ] Risk alert emails (scan detected increased risk)
- [ ] Weekly digest emails (summary of activity)
- [ ] Email preference center in dashboard
- [ ] A/B testing for subject lines
- [ ] Open/click tracking integration
- [ ] Unsubscribe handling

