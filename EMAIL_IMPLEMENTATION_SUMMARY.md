# Email System Implementation Summary

## What's New

Your Sentinel application now has a fully functional email system powered by your MS365 domain (sentinel-agency.com). The system automatically sends professional emails to users at key moments in their journey.

## Key Features Implemented

### 1. **Automatic Scan Report Delivery** 🎉
- **What**: Paid users (Basic, Pro, Agency) automatically receive detailed scan reports via email when scans complete
- **Includes**: Full PDF report with executive summary, findings, and remediation steps
- **Branding**: Professional emails from `noreply@sentinel-agency.com`

### 2. **MS365 Integration**
- **SMTP**: Configured for Microsoft 365 SMTP (smtp.office365.com)
- **Port**: 587 with STARTTLS
- **From Address**: `Sentinel Agency <noreply@sentinel-agency.com>`

### 3. **Complete Email Suite**
All these emails are now automated:
- ✅ Welcome emails for new signups
- ✅ Detailed scan reports (PDF attached) for paid users
- ✅ Trial scan teasers for free users
- ✅ Scan quota alerts (2 remaining, 1 remaining)
- ✅ Pre-reset reminders (5 days, 24 hours)

## Files Modified

### Core Email Service
- **`server/services/emailService.js`**
  - Updated SMTP configuration for MS365
  - Changed default sender to `noreply@sentinel-agency.com`
  - Added TLS settings for MS365 compatibility

### Scan Completion Logic
- **`server/routes/scans.js`**
  - Added automatic email sending after scan completion
  - Checks user subscription plan
  - Sends full report to Basic/Pro/Agency users
  - Sends teaser email to free users

### Documentation
- **`ENVIRONMENT.md`** - Updated with MS365 SMTP configuration
- **`EMAIL_SYSTEM.md`** - Updated integration points
- **`EMAIL_SYSTEM_UPDATE.md`** - Comprehensive setup guide (NEW)
- **`EMAIL_QUICK_REFERENCE.md`** - Quick reference guide (NEW)

### Setup Scripts
- **`scripts/setup-ms365-email.sh`** - Interactive setup script (NEW)
- **`scripts/test-email.js`** - Email system test script (NEW)

## How It Works

### When a User Runs a Scan

1. **Scan completes** in `server/routes/scans.js`
2. **Check user's plan** from subscriptions table
3. **If paid plan** (basic/pro/agency):
   - Generate PDF report
   - Send email with PDF attachment
   - Log email event
4. **If free plan**:
   - Send teaser email with upgrade CTA

### Email Flow
```
Scan Completes
    ↓
Check User Plan
    ↓
├─ Paid Plan → Generate PDF → Send Report Email
│                               ↓
│                          Log to email_events
│
└─ Free Plan → Send Teaser Email
                    ↓
               Log to email_events
```

## Setup Instructions

### Quick Setup (5 minutes)

1. **Run the setup script**:
   ```bash
   ./scripts/setup-ms365-email.sh
   ```

2. **Choose deployment target**:
   - Option 1: Local development (updates .env)
   - Option 2: Production (sets Fly.io secrets)

3. **Enter your MS365 credentials**:
   - Email: `noreply@sentinel-agency.com`
   - Password: Your MS365 password
   - From Name: `Sentinel Agency`

4. **Restart/Deploy**:
   - Local: `npm run server`
   - Production: `git push` (triggers deploy)

### Manual Setup

**Local Development** - Add to `.env`:
```bash
SMTP_HOST=smtp.office365.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=noreply@sentinel-agency.com
SMTP_PASS=your-password-here
EMAIL_FROM=Sentinel Agency <noreply@sentinel-agency.com>
```

**Production (Fly.io)** - Set secrets:
```bash
fly secrets set \
  SMTP_HOST=smtp.office365.com \
  SMTP_PORT=587 \
  SMTP_SECURE=false \
  SMTP_USER=noreply@sentinel-agency.com \
  SMTP_PASS="your-password" \
  EMAIL_FROM="Sentinel Agency <noreply@sentinel-agency.com>" \
  -a sentinel-api
```

## Testing

### Test Email Configuration
```bash
node scripts/test-email.js
```

This will:
- ✓ Check environment variables
- ✓ Verify SMTP connection
- ✓ Test database connection
- ✓ Show email history
- ✓ Provide commands to send test emails

### Test Scan Report Email

1. **Create test user with paid plan**:
   ```sql
   UPDATE subscriptions SET plan = 'pro' WHERE user_id = 'user-id';
   ```

2. **Run a scan** for that user through the UI

3. **Check logs** for confirmation:
   ```bash
   # Development
   npm run server | grep "📧"
   
   # Production
   fly logs -a sentinel-api | grep "📧"
   ```

Expected output:
```
📧 Sending scan report to user@example.com (plan: pro)
Report email sent: <message-id>
```

4. **Check email** - User should receive:
   - Subject: "Sentinel.ai Legal Risk Report - domain.com"
   - PDF attachment with full report
   - Link to view online

### Test Welcome Email
```javascript
node -e "require('./server/services/emailEventService').triggerWelcomeEmail('user-id')"
```

## Monitoring

### Check Email Logs
```sql
-- Recent emails
SELECT * FROM email_events 
ORDER BY sent_at DESC 
LIMIT 20;

-- Email stats (last 7 days)
SELECT 
  email_type,
  COUNT(*) as total,
  COUNT(CASE WHEN status = 'sent' THEN 1 END) as sent,
  COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed
FROM email_events
WHERE sent_at >= NOW() - INTERVAL '7 days'
GROUP BY email_type;
```

### Check Server Logs
```bash
# Development
npm run server | grep "email"

# Production
fly logs -a sentinel-api | grep "email"
```

### Verify SMTP Connection
```bash
node scripts/test-email.js
```

## Troubleshooting

### Issue: No emails sending

**Solution 1**: Check environment variables
```bash
# Local
echo $SMTP_USER

# Production
fly secrets list -a sentinel-api
```

**Solution 2**: Test SMTP connection
```bash
node scripts/test-email.js
```

**Solution 3**: Check MS365 settings
- Verify mailbox exists and is licensed
- Enable "SMTP AUTH" in MS365 admin center
- If using MFA, create app-specific password

### Issue: Emails go to spam

**Solution**: Set up DNS records for your domain

1. **SPF Record**:
   ```
   v=spf1 include:spf.protection.outlook.com ~all
   ```

2. **DKIM** (get from MS365 admin center)

3. **DMARC Record**:
   ```
   v=DMARC1; p=quarantine; rua=mailto:dmarc@sentinel-agency.com
   ```

### Issue: PDF not attached

**Solution 1**: Verify dependencies
```bash
npm install pdfkit
```

**Solution 2**: Check scan completed
```sql
SELECT status, scan_data FROM scans WHERE id = 'scan-id';
```

### Issue: MS365 authentication error

Common errors and solutions:

| Error | Solution |
|-------|----------|
| `535 5.7.3 Authentication unsuccessful` | Wrong password or account locked |
| `550 5.7.60` | Email not verified or SMTP AUTH disabled |
| Connection timeout | Check firewall, verify host is `smtp.office365.com` |

## Email Template Customization

All email templates are in `server/services/emailService.js`.

### Change Email Colors
```javascript
// In emailService.js, look for these color codes:
#4a7c59  // Primary green
#1a1a2e  // Dark navy
#ef4444  // Error red
#f59e0b  // Warning orange
```

### Update Email Copy
Find the method for the email type:
- `sendWelcomeConfirmationEmail()` - Welcome emails
- `sendReportEmail()` - Scan report emails
- `sendQuotaUrgencyEmail()` - Quota alerts
- `sendTrialScanEmail()` - Trial scan teasers

## Background Email Worker

For quota reminders, enable the background worker:

```bash
# Local development
ENABLE_EMAIL_SCHEDULER=true npm run server

# Production
fly secrets set ENABLE_EMAIL_SCHEDULER=true -a sentinel-api
```

The worker runs twice daily (9 AM and 5 PM UTC) to send:
- 5-day reset reminders
- 24-hour reset reminders
- Checks all paid users for quota alerts

## Next Steps

### Immediate
1. ✅ Run setup script: `./scripts/setup-ms365-email.sh`
2. ✅ Test email system: `node scripts/test-email.js`
3. ✅ Complete a test scan with a paid account
4. ✅ Verify email delivery

### Optional Enhancements
- [ ] Set up DNS records (SPF, DKIM, DMARC) for better deliverability
- [ ] Enable background email worker for quota reminders
- [ ] Customize email templates with your branding
- [ ] Add custom email preferences in user settings
- [ ] Set up email analytics (open/click tracking)

## Documentation

- **Quick Reference**: `EMAIL_QUICK_REFERENCE.md`
- **Full Setup Guide**: `EMAIL_SYSTEM_UPDATE.md`
- **System Architecture**: `EMAIL_SYSTEM.md`
- **Environment Vars**: `ENVIRONMENT.md`

## Support

Need help?
1. Run test script: `node scripts/test-email.js`
2. Check logs: `fly logs -a sentinel-api | grep email`
3. Review email_events table for failures
4. Check this summary for common issues

---

**Status**: ✅ Ready to use  
**Last Updated**: January 2026  
**Version**: 1.0
