# Email System Update - MS365 Integration

## Updates Made

### 1. MS365 Email Configuration

Updated `emailService.js` to support Microsoft 365 (sentinel-agency.com):

- **SMTP Host**: `smtp.office365.com`
- **Port**: 587 (STARTTLS)
- **From Address**: `noreply@sentinel-agency.com`
- Added TLS configuration for MS365 compatibility

### 2. Automatic Scan Report Delivery

**New Feature**: Paid users (Basic, Pro, Agency) now automatically receive detailed scan reports via email when scans complete.

**Implementation**:
- Modified `server/routes/scans.js` scan completion logic
- After scan completes, checks user's subscription plan
- If plan is `basic`, `pro`, or `agency`, automatically sends report email with PDF attachment
- Non-blocking async operation (doesn't delay scan completion)

**Email Content**:
- Professional HTML email with Sentinel branding
- Risk score and scan summary
- Full PDF report attached with:
  - Executive summary
  - All scanned pages
  - Privacy risk indicators (with page locations)
  - Accessibility violations (with page locations)
  - Findings organized by applicable laws
  - Prioritized remediation checklist
- Link to view report online in dashboard
- Disclaimer footer

### 3. Email Types Summary

The system now sends these emails automatically:

| Email Type | Trigger | Recipients | Content |
|------------|---------|------------|---------|
| **Welcome Confirmation** | User signs up | All users | Account activation, first scan CTA |
| **Detailed Scan Report** | Scan completes | Basic, Pro, Agency | Full report with PDF attachment |
| **Trial Scan Teaser** | Trial scan completes | Free users | Summary with upgrade CTA |
| **Quota Alert (2 remaining)** | Scans remaining = 2 | Paid users | Early warning, usage meter |
| **Quota Alert (1 remaining)** | Scans remaining = 1 | Paid users | High urgency reminder |
| **5-Day Reset Reminder** | 5 days before reset | Paid users | Don't waste unused scans |
| **24-Hour Reset Reminder** | 24 hours before reset | Paid users | Final reminder |

### 4. Environment Configuration

Add these to your `.env` or Fly.io secrets:

```bash
# MS365 SMTP Configuration
SMTP_HOST=smtp.office365.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=noreply@sentinel-agency.com
SMTP_PASS=your-ms365-password
EMAIL_FROM=Sentinel Agency <noreply@sentinel-agency.com>
```

## Setup Instructions

### For Development (Local)

1. Update your `.env` file with MS365 credentials:
```bash
SMTP_HOST=smtp.office365.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=noreply@sentinel-agency.com
SMTP_PASS=your-password-here
EMAIL_FROM=Sentinel Agency <noreply@sentinel-agency.com>
```

2. Restart your server:
```bash
npm run server
```

3. Test by completing a scan with a paid account

### For Production (Fly.io)

1. Set secrets via Fly CLI:
```bash
fly secrets set \
  SMTP_HOST=smtp.office365.com \
  SMTP_PORT=587 \
  SMTP_SECURE=false \
  SMTP_USER=noreply@sentinel-agency.com \
  SMTP_PASS="your-password-here" \
  EMAIL_FROM="Sentinel Agency <noreply@sentinel-agency.com>"
```

2. Deploy the updated code:
```bash
git add .
git commit -m "Add MS365 email integration and automatic report delivery"
git push
```

3. Verify email sending in logs:
```bash
fly logs -a sentinel-api
```

Look for:
- `📧 Sending scan report to user@example.com (plan: pro)`
- `Report email sent: <message-id>`

## Testing

### Test Welcome Email
```javascript
// In Node console or test script
const emailEventService = require('./server/services/emailEventService');
await emailEventService.triggerWelcomeEmail('user-uuid-here');
```

### Test Scan Report Email
1. Create a test user with a paid subscription
2. Run a scan for that user
3. Check that email is sent when scan completes
4. Verify PDF attachment is included

### Test Quota Emails
```javascript
const emailEventService = require('./server/services/emailEventService');
await emailEventService.evaluateQuotaEmails('user-uuid-here');
```

## Monitoring

### Check Email Logs
```sql
-- Recent emails sent
SELECT * FROM email_events 
ORDER BY sent_at DESC 
LIMIT 20;

-- Email volume by type
SELECT email_type, COUNT(*) as count
FROM email_events
WHERE sent_at >= NOW() - INTERVAL '7 days'
GROUP BY email_type;

-- Failed emails
SELECT * FROM email_events
WHERE status = 'failed'
ORDER BY sent_at DESC;
```

### Email Worker Status

The background email worker (for quota reminders) runs automatically if `ENABLE_EMAIL_SCHEDULER=true` is set.

Check worker health:
```bash
fly logs -a sentinel-api | grep "📧"
```

You should see:
- `📧 Email worker health check - Active jobs: 2`
- `📧 Daily email job complete: X users processed, Y emails sent`

## Troubleshooting

### Emails Not Sending

1. **Check SMTP credentials**:
   - Verify MS365 password is correct
   - Ensure noreply@sentinel-agency.com mailbox exists
   - Check that mailbox has proper licenses

2. **Check logs**:
   ```bash
   fly logs -a sentinel-api | grep "email"
   ```

3. **Verify transporter initialization**:
   - Look for "Email service not configured" warning
   - Check that all SMTP environment variables are set

### PDF Generation Fails

1. **Check dependencies**:
   ```bash
   npm install pdfkit
   ```

2. **Verify scan has completed**:
   ```sql
   SELECT status FROM scans WHERE id = 'scan-uuid';
   ```

3. **Check for findings**:
   ```sql
   SELECT COUNT(*) FROM findings WHERE scan_id = 'scan-uuid';
   ```

### MS365 Authentication Issues

Common errors:
- `535 5.7.3 Authentication unsuccessful`: Wrong password or account locked
- `550 5.7.60`: Email address not verified in MS365
- `Connection timeout`: Check firewall/network settings

Solutions:
1. Reset MS365 password
2. Enable "SMTP AUTH" in MS365 admin center
3. Use app-specific password if MFA is enabled
4. Verify mailbox is licensed and active

## Future Enhancements

Potential additions to the email system:

- [ ] **Risk Alert Emails**: Notify when new high-severity findings appear
- [ ] **Weekly Digest**: Summary of all activity across websites
- [ ] **Schedule Success/Failure**: Email when scheduled scans run
- [ ] **Team Notifications**: CC team members on reports
- [ ] **Custom Email Templates**: Allow branding customization
- [ ] **Email Preferences Center**: Let users control which emails they receive
- [ ] **Unsubscribe Links**: Comply with email marketing regulations
- [ ] **Email Analytics**: Track open rates, click rates (via SendGrid/Postmark API)
- [ ] **Multi-language Support**: Send emails in user's preferred language
- [ ] **Attachment Options**: Choose between PDF, CSV, or both

## Support

For email-related issues:
1. Check logs: `fly logs -a sentinel-api`
2. Review email events: `SELECT * FROM email_events WHERE status = 'failed'`
3. Test SMTP connection manually using telnet or an SMTP test tool
4. Contact MS365 support if authentication issues persist
