# Email System - Quick Reference

## Overview

Sentinel's email system automatically sends professional emails to users at key moments in their journey.

## Email Types

### 1. Welcome Email
- **When**: User signs up
- **Who**: All new users
- **Content**: Account confirmation, intro to features, CTA to run first scan

### 2. Scan Report Email (NEW! 🎉)
- **When**: Scan completes
- **Who**: Basic, Pro, and Agency subscribers
- **Content**: Full report with PDF attachment containing:
  - Executive summary
  - All scanned pages
  - Privacy and accessibility findings
  - Remediation checklist
  - Link to view online

### 3. Trial Scan Teaser Email
- **When**: Free user completes trial scan
- **Who**: Free tier users
- **Content**: Summary of findings, upgrade CTA

### 4. Scan Quota Alerts
- **When**: Running low on scans OR nearing billing cycle reset
- **Who**: Paid subscribers
- **Types**:
  - "2 scans remaining" - early warning
  - "1 scan remaining" - high urgency
  - "5 days until reset" - reminder to use scans
  - "24 hours until reset" - final reminder

## Quick Setup

### For Local Development

1. **Add to `.env`**:
```bash
SMTP_HOST=smtp.office365.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=noreply@sentinel-agency.com
SMTP_PASS=your-password-here
EMAIL_FROM=Sentinel Agency <noreply@sentinel-agency.com>
```

2. **Restart server**:
```bash
npm run server
```

### For Production (Fly.io)

**Option 1: Using the setup script** (Recommended):
```bash
./scripts/setup-ms365-email.sh
```

**Option 2: Manually set secrets**:
```bash
fly secrets set \
  SMTP_HOST=smtp.office365.com \
  SMTP_PORT=587 \
  SMTP_SECURE=false \
  SMTP_USER=noreply@sentinel-agency.com \
  SMTP_PASS="your-password" \
  EMAIL_FROM="Sentinel Agency <noreply@sentinel-agency.com>"
```

## Testing

### Test Welcome Email
```javascript
const emailEventService = require('./server/services/emailEventService');
await emailEventService.triggerWelcomeEmail('user-id');
```

### Test Scan Report (Paid User)
1. Create test user with `basic`, `pro`, or `agency` plan
2. Complete a scan
3. Check email for PDF report

### Test Quota Alerts
```javascript
await emailEventService.evaluateQuotaEmails('user-id');
```

## Monitoring

### Check Recent Emails
```sql
SELECT 
  email_type,
  status,
  sent_at,
  message_id
FROM email_events 
ORDER BY sent_at DESC 
LIMIT 20;
```

### Email Volume Stats
```sql
SELECT 
  email_type,
  COUNT(*) as sent,
  COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed
FROM email_events
WHERE sent_at >= NOW() - INTERVAL '7 days'
GROUP BY email_type;
```

### Check Logs
```bash
# Development
npm run server | grep "📧"

# Production
fly logs -a sentinel-api | grep "📧"
```

Look for:
- `📧 Sending scan report to user@example.com (plan: pro)`
- `Report email sent: <message-id>`
- `Welcome email sent: <message-id>`

## Troubleshooting

### No Emails Sending

**Check 1: SMTP credentials**
```bash
# Verify environment variables are set
echo $SMTP_USER
echo $SMTP_HOST

# Or in production
fly secrets list -a sentinel-api
```

**Check 2: Email service initialized**
Look for this in logs when server starts:
```
Email service not configured - emails will be logged to console
```
If you see this, SMTP credentials are missing.

**Check 3: MS365 mailbox settings**
- Ensure mailbox exists and is licensed
- Enable "SMTP AUTH" in MS365 admin center
- If using MFA, create an app-specific password

### PDF Not Attached

**Check dependencies**:
```bash
npm list pdfkit
```

**Verify scan completed**:
```sql
SELECT status, scan_data FROM scans WHERE id = 'scan-id';
```

### Emails Going to Spam

**Solutions**:
1. Add SPF record to DNS:
   ```
   v=spf1 include:spf.protection.outlook.com ~all
   ```

2. Add DKIM record (get from MS365 admin center)

3. Add DMARC record:
   ```
   v=DMARC1; p=quarantine; rua=mailto:dmarc@sentinel-agency.com
   ```

4. Verify sender domain in MS365

## Email Template Customization

All email templates are in `server/services/emailService.js`. Each method returns HTML.

### Update Email Colors
Look for these color codes in the templates:
- Primary: `#4a7c59` (green)
- Dark: `#1a1a2e` (navy)
- Error: `#ef4444` (red)
- Warning: `#f59e0b` (orange)

### Update Email Copy
Search for the email type method:
- `sendWelcomeConfirmationEmail()` - Welcome emails
- `sendReportEmail()` - Scan report emails
- `sendQuotaUrgencyEmail()` - Quota alerts
- `sendTrialScanEmail()` - Trial scan teasers

## Background Email Worker

For quota reminder emails, a background worker runs twice daily (9 AM and 5 PM UTC).

### Enable in Production
```bash
fly secrets set ENABLE_EMAIL_SCHEDULER=true -a sentinel-api
```

### Run as Standalone Process (Alternative)
```bash
# In a separate process/container
node server/workers/emailWorker.js
```

### Check Worker Health
```bash
fly logs -a sentinel-api | grep "Email worker health check"
```

Expected output:
```
📧 Email worker health check - Active jobs: 2
📧 Daily email job complete: 50 users processed, 3 emails sent, 0 errors
```

## Advanced Features

### Email Event Tracking
All emails are logged in the `email_events` table:
- Prevents duplicate sends (idempotency)
- Tracks delivery status
- Stores message IDs
- Records metadata (plan, scan count, etc.)

### Rate Limiting
- 48-hour cooldown between quota emails
- One email per type per billing cycle
- Prevents spam even if worker runs multiple times

### Graceful Failures
Email failures don't block core operations:
```javascript
// Async, non-blocking
emailService.sendReportEmail(scanId, userId, email).catch(error => {
  console.error('Failed to send email:', error);
});
```

## MS365-Specific Notes

### Authentication
MS365 uses SMTP AUTH on port 587 with STARTTLS.

**Required settings**:
```
Host: smtp.office365.com
Port: 587
Secure: false (STARTTLS is used)
```

### Common Issues

**Error: "535 5.7.3 Authentication unsuccessful"**
- Wrong password
- Account locked
- MFA enabled (use app password)

**Error: "550 5.7.60"**
- Email address not verified
- Mailbox not licensed
- SMTP AUTH disabled in admin center

**Connection timeout**
- Firewall blocking port 587
- Network issues
- Wrong SMTP host

### Best Practices

1. **Use dedicated mailbox**: `noreply@sentinel-agency.com`
2. **Don't use personal accounts**: May hit sending limits
3. **Enable SMTP AUTH**: Required for automated sending
4. **Set up SPF/DKIM/DMARC**: Improves deliverability
5. **Monitor bounce rates**: Check email_events for failures

## Future Enhancements

Ideas for email system improvements:

- [ ] Risk alert emails (high severity findings)
- [ ] Weekly digest emails
- [ ] Team notifications (CC multiple recipients)
- [ ] Email preferences center
- [ ] Unsubscribe links
- [ ] Multi-language support
- [ ] Custom templates per customer
- [ ] Email analytics (open/click rates)
- [ ] A/B testing for subject lines
- [ ] Scheduled scan result emails

## Support

Need help?
1. Check this guide
2. Review logs: `fly logs -a sentinel-api`
3. Query email_events table for failures
4. Test SMTP connection manually
5. Review MS365 mailbox settings

For detailed documentation, see:
- `EMAIL_SYSTEM.md` - Full system architecture
- `EMAIL_SYSTEM_UPDATE.md` - Recent changes and setup
- `ENVIRONMENT.md` - All environment variables
