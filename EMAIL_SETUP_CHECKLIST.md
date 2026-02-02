# Email System Setup Checklist

Use this checklist to set up and verify your email system.

## Prerequisites

- [ ] MS365 account with sentinel-agency.com domain
- [ ] Mailbox created: `noreply@sentinel-agency.com`
- [ ] Mailbox password ready
- [ ] SMTP AUTH enabled in MS365 admin center

## Setup Steps

### 1. Configure Email Settings

**Option A: Use setup script (Recommended)**
- [ ] Run `./scripts/setup-ms365-email.sh`
- [ ] Choose deployment target (local or production)
- [ ] Enter MS365 credentials
- [ ] Confirm configuration

**Option B: Manual setup**
- [ ] Add environment variables (see below)
- [ ] Restart server (local) or deploy (production)

### 2. Environment Variables

**For Local Development** - Add to `.env`:
```bash
SMTP_HOST=smtp.office365.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=noreply@sentinel-agency.com
SMTP_PASS=your-password-here
EMAIL_FROM=Sentinel Agency <noreply@sentinel-agency.com>
```

**For Production (Fly.io)** - Set secrets:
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

### 3. Test Email System

- [ ] Run test script: `node scripts/test-email.js`
- [ ] Verify all tests pass:
  - [ ] Environment variables set
  - [ ] Email transporter initialized
  - [ ] SMTP connection successful
  - [ ] Database connection successful

### 4. Test Email Delivery

**Welcome Email**
- [ ] Create a new test user account
- [ ] Check test user's inbox
- [ ] Verify welcome email received

**Scan Report Email**
- [ ] Create test user with paid plan (Basic/Pro/Agency)
- [ ] Run a scan for that user
- [ ] Wait for scan to complete
- [ ] Check user's inbox
- [ ] Verify email received with PDF attachment
- [ ] Open PDF and verify it's complete

**Check Logs**
- [ ] Development: `npm run server | grep "📧"`
- [ ] Production: `fly logs -a sentinel-api | grep "📧"`
- [ ] Verify log shows: `📧 Sending scan report to user@example.com`
- [ ] Verify log shows: `Report email sent: <message-id>`

### 5. Verify Email Events

- [ ] Query email_events table:
```sql
SELECT * FROM email_events ORDER BY sent_at DESC LIMIT 10;
```
- [ ] Confirm emails are logged
- [ ] Verify status is 'sent' (not 'failed')
- [ ] Check message_id is populated

## Optional: Improve Deliverability

### DNS Records Setup

**SPF Record**
- [ ] Add TXT record to sentinel-agency.com:
```
v=spf1 include:spf.protection.outlook.com ~all
```

**DKIM**
- [ ] Generate DKIM keys in MS365 admin center
- [ ] Add CNAME records provided by MS365
- [ ] Wait 24-48 hours for DNS propagation
- [ ] Verify DKIM in MS365 admin center

**DMARC**
- [ ] Add TXT record to sentinel-agency.com:
```
v=DMARC1; p=quarantine; rua=mailto:dmarc@sentinel-agency.com
```

### Verify DNS Records
- [ ] Use MXToolbox to check SPF: https://mxtoolbox.com/spf.aspx
- [ ] Use MXToolbox to check DKIM: https://mxtoolbox.com/dkim.aspx
- [ ] Use MXToolbox to check DMARC: https://mxtoolbox.com/dmarc.aspx

## Optional: Enable Background Email Worker

For quota reminder emails (5-day and 24-hour reminders):

**Local Development**
- [ ] Add to `.env`: `ENABLE_EMAIL_SCHEDULER=true`
- [ ] Restart server

**Production (Fly.io)**
- [ ] Set secret: `fly secrets set ENABLE_EMAIL_SCHEDULER=true -a sentinel-api`
- [ ] Monitor logs: `fly logs -a sentinel-api | grep "Email worker"`
- [ ] Verify health checks appear every 30 minutes

## Troubleshooting Checklist

If emails aren't sending:

- [ ] Run test script: `node scripts/test-email.js`
- [ ] Check environment variables are set
- [ ] Verify SMTP password is correct
- [ ] Test SMTP connection from server
- [ ] Check MS365 mailbox is licensed and active
- [ ] Verify SMTP AUTH is enabled in MS365
- [ ] Check server logs for error messages
- [ ] Query email_events for failed sends
- [ ] Verify firewall allows outbound port 587

If emails go to spam:

- [ ] Set up SPF record
- [ ] Set up DKIM
- [ ] Set up DMARC
- [ ] Warm up sending domain (start with low volume)
- [ ] Check sender reputation (use mxtoolbox.com)
- [ ] Avoid spam trigger words in subject lines

## Verification Commands

```bash
# Test email configuration
node scripts/test-email.js

# Check environment variables
echo $SMTP_USER

# Check Fly.io secrets
fly secrets list -a sentinel-api

# Monitor email logs (development)
npm run server | grep "📧"

# Monitor email logs (production)
fly logs -a sentinel-api | grep "📧"

# Check email events in database
psql $DATABASE_URL -c "SELECT * FROM email_events ORDER BY sent_at DESC LIMIT 10;"

# Check recent scans that should have triggered emails
psql $DATABASE_URL -c "
  SELECT s.id, u.email, sub.plan, s.completed_at 
  FROM scans s 
  JOIN users u ON s.user_id = u.id 
  LEFT JOIN subscriptions sub ON u.id = sub.user_id 
  WHERE s.status = 'completed' 
  ORDER BY s.completed_at DESC 
  LIMIT 5;
"
```

## Success Criteria

✅ All setup steps completed  
✅ Test script passes all checks  
✅ Test welcome email received  
✅ Test scan report email received with PDF  
✅ Logs show successful email sending  
✅ email_events table shows 'sent' status  
✅ No failed emails in email_events  
✅ Emails arrive in inbox (not spam)  

## Support Resources

- **Quick Reference**: `EMAIL_QUICK_REFERENCE.md`
- **Setup Guide**: `EMAIL_SYSTEM_UPDATE.md`
- **Implementation Summary**: `EMAIL_IMPLEMENTATION_SUMMARY.md`
- **Full Documentation**: `EMAIL_SYSTEM.md`
- **Environment Vars**: `ENVIRONMENT.md`

## Common Issues & Solutions

| Issue | Quick Fix |
|-------|-----------|
| "Email service not configured" | Check environment variables are set |
| "535 Authentication unsuccessful" | Verify MS365 password, check SMTP AUTH enabled |
| "Connection timeout" | Check firewall, verify SMTP_HOST is correct |
| "PDF not attached" | Run `npm install pdfkit`, verify scan completed |
| Emails go to spam | Set up SPF, DKIM, DMARC records |
| No emails sending | Run test script to diagnose issue |

## Next Steps After Setup

1. **Monitor for first 24 hours**
   - Watch logs for successful sends
   - Check email_events table
   - Test with real user accounts

2. **Set up DNS records** (if not done)
   - Improves deliverability
   - Prevents emails going to spam

3. **Enable background worker** (optional)
   - For quota reminder emails
   - Runs twice daily automatically

4. **Customize templates** (optional)
   - Update branding in emailService.js
   - Adjust colors and copy

5. **Monitor email metrics**
   - Track send rates
   - Monitor failure rates
   - Check user engagement

---

**Setup Date**: __________  
**Completed By**: __________  
**Status**: ⬜ Not Started | ⬜ In Progress | ⬜ Complete
