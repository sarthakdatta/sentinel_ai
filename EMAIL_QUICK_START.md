# 🚀 Quick Start: Enable Email System (5 Minutes)

## What You're Setting Up

Your Sentinel app will automatically email users:
- **Welcome emails** when they sign up
- **Full scan reports with PDF** when paid users complete scans
- **Quota reminders** when scans are running low

## Step 1: Run Setup Script (2 minutes)

```bash
cd /Users/sarthakdatta/Desktop/sentinel
./scripts/setup-ms365-email.sh
```

**Enter when prompted:**
1. Choose deployment: `1` for local dev, `2` for production
2. Email: `noreply@sentinel-agency.com`
3. Password: Your MS365 password
4. From Name: `Sentinel Agency`

## Step 2: Restart/Deploy (1 minute)

**Local Development:**
```bash
npm run server
```

**Production (Fly.io):**
```bash
git add .
git commit -m "Configure MS365 email system"
git push
```

## Step 3: Test It Works (2 minutes)

```bash
node scripts/test-email.js
```

**You should see:**
```
✓ All required environment variables are set
✓ Email transporter initialized
✓ SMTP connection successful
✓ Database connection successful
✅ All tests passed!
```

## Step 4: Verify Email Sending

**Run a test scan** with a paid user account and check:

```bash
# Watch logs for confirmation
npm run server | grep "📧"

# Or in production
fly logs -a sentinel-api | grep "📧"
```

**Look for:**
```
📧 Sending scan report to user@example.com (plan: pro)
Report email sent: <message-id>
```

## That's It! 🎉

Your email system is now live. Users on Basic, Pro, and Agency plans will automatically receive detailed scan reports when scans complete.

---

## Troubleshooting

**Issue: Test script fails**
→ Check MS365 credentials: `echo $SMTP_USER`

**Issue: No emails sending**
→ Verify SMTP AUTH enabled in MS365 admin center

**Issue: Emails go to spam**
→ Set up SPF/DKIM/DMARC records (see `EMAIL_SETUP_CHECKLIST.md`)

---

## Need More Help?

- **Setup Checklist**: `EMAIL_SETUP_CHECKLIST.md`
- **Full Guide**: `EMAIL_IMPLEMENTATION_SUMMARY.md`
- **Quick Reference**: `EMAIL_QUICK_REFERENCE.md`
