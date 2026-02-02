# Email System Visual Flow

## 📧 Complete Email Flow Diagram

```
┌──────────────────────────────────────────────────────────────────┐
│                     SENTINEL EMAIL SYSTEM                         │
│                  (Powered by MS365 sentinel-agency.com)           │
└──────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│  TRIGGER POINT 1: User Signs Up                                 │
└─────────────────────────────────────────────────────────────────┘
                            ↓
                   ┌────────────────┐
                   │  New User      │
                   │  Registered    │
                   └────────┬───────┘
                            ↓
                   ┌────────────────┐
                   │  Check Prior   │
                   │  Scans?        │
                   └────┬───────┬───┘
                        │       │
            ┌───────────┘       └───────────┐
            ↓                                ↓
    ┌──────────────┐                ┌──────────────┐
    │ Has Prior    │                │  No Prior    │
    │ Scan         │                │  Scan        │
    └──────┬───────┘                └──────┬───────┘
           ↓                                ↓
    ┌──────────────┐                ┌──────────────┐
    │ Email:       │                │ Email:       │
    │ "Your report │                │ "Run your    │
    │  is ready"   │                │  first scan" │
    └──────────────┘                └──────────────┘


┌─────────────────────────────────────────────────────────────────┐
│  TRIGGER POINT 2: Scan Completes                                │
└─────────────────────────────────────────────────────────────────┘
                            ↓
                   ┌────────────────┐
                   │  Scan          │
                   │  Completed     │
                   └────────┬───────┘
                            ↓
                   ┌────────────────┐
                   │  Check User    │
                   │  Plan          │
                   └────┬───────────┘
                        │
        ┌───────────────┼───────────────┐
        ↓               ↓               ↓
  ┌──────────┐    ┌──────────┐    ┌──────────┐
  │ Free     │    │ Trial    │    │ Paid     │
  │ Plan     │    │ Scan     │    │ Plan     │
  └────┬─────┘    └────┬─────┘    └────┬─────┘
       │               │               │
       ↓               ↓               ↓
  ┌──────────┐    ┌──────────┐    ┌──────────┐
  │ No Email │    │ Email:   │    │ Email:   │
  │          │    │ "Upgrade │    │ Full     │
  │          │    │ for full │    │ Report   │
  │          │    │ report"  │    │ + PDF    │
  └──────────┘    └──────────┘    └────┬─────┘
                                       │
                                       ↓
                              ┌─────────────────┐
                              │ Generate PDF:   │
                              │ - Risk Score    │
                              │ - All Pages     │
                              │ - Findings      │
                              │ - Remediation   │
                              └─────────────────┘


┌─────────────────────────────────────────────────────────────────┐
│  TRIGGER POINT 3: After Each Scan (Quota Check)                 │
└─────────────────────────────────────────────────────────────────┘
                            ↓
                   ┌────────────────┐
                   │  Check Scans   │
                   │  Remaining     │
                   └────┬───────────┘
                        │
        ┌───────────────┼───────────────┐
        ↓               ↓               ↓
  ┌──────────┐    ┌──────────┐    ┌──────────┐
  │ 2 Scans  │    │ 1 Scan   │    │ Other    │
  │ Left     │    │ Left     │    │ Amount   │
  └────┬─────┘    └────┬─────┘    └────┬─────┘
       │               │               │
       ↓               ↓               ↓
  ┌──────────┐    ┌──────────┐    ┌──────────┐
  │ Email:   │    │ Email:   │    │ No Email │
  │ "2 scans │    │ "Last    │    │          │
  │ left!"   │    │ scan!"   │    │          │
  └──────────┘    └──────────┘    └──────────┘


┌─────────────────────────────────────────────────────────────────┐
│  TRIGGER POINT 4: Background Worker (2x Daily)                  │
│  Runs at 9 AM and 5 PM UTC                                      │
└─────────────────────────────────────────────────────────────────┘
                            ↓
                   ┌────────────────┐
                   │  Check All     │
                   │  Paid Users    │
                   └────┬───────────┘
                        │
        ┌───────────────┼───────────────┐
        ↓               ↓               ↓
  ┌──────────┐    ┌──────────┐    ┌──────────┐
  │ 5 Days   │    │ 24 Hours │    │ No Alert │
  │ to Reset │    │ to Reset │    │ Needed   │
  └────┬─────┘    └────┬─────┘    └──────────┘
       │               │
       ↓               ↓
  ┌──────────┐    ┌──────────┐
  │ Email:   │    │ Email:   │
  │ "Don't   │    │ "Final   │
  │ waste    │    │ reminder"│
  │ scans!"  │    │          │
  └──────────┘    └──────────┘


┌─────────────────────────────────────────────────────────────────┐
│  EMAIL TRACKING & LOGGING                                        │
└─────────────────────────────────────────────────────────────────┘

    Every email sent → Logged to email_events table
                            ↓
                   ┌────────────────┐
                   │  Record:       │
                   │  - Type        │
                   │  - User ID     │
                   │  - Status      │
                   │  - Message ID  │
                   │  - Metadata    │
                   │  - Timestamp   │
                   └────────────────┘
                            ↓
                   ┌────────────────┐
                   │  Prevents:     │
                   │  - Duplicates  │
                   │  - Spam        │
                   │  - Overlaps    │
                   └────────────────┘


┌─────────────────────────────────────────────────────────────────┐
│  RATE LIMITING & COOLDOWNS                                       │
└─────────────────────────────────────────────────────────────────┘

    Quota Email Sent
            ↓
    ┌────────────────┐
    │  Start 48-Hour │
    │  Cooldown      │
    └────────┬───────┘
             │
             ↓ (Next 48 hours)
    ┌────────────────┐
    │  Block Other   │
    │  Quota Emails  │
    └────────────────┘


┌─────────────────────────────────────────────────────────────────┐
│  EMAIL CONTENT SUMMARY                                           │
└─────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│ Welcome Email                                                │
├──────────────────────────────────────────────────────────────┤
│ Subject: Welcome to Sentinel.ai — Your Account is Ready     │
│ Content:                                                     │
│  • Account confirmation                                      │
│  • Introduction to features                                  │
│  • What we check (GDPR, ADA, etc.)                          │
│  • CTA: Run first scan OR View prior report                 │
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│ Scan Report Email (Paid Users)                              │
├──────────────────────────────────────────────────────────────┤
│ Subject: Sentinel.ai Legal Risk Report - domain.com         │
│ Content:                                                     │
│  • Scan summary (risk score, date)                          │
│  • Report includes section                                   │
│  • PDF Attachment with full report                           │
│  • Link to view online                                       │
│  • Legal disclaimer                                          │
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│ Trial Scan Email (Free Users)                               │
├──────────────────────────────────────────────────────────────┤
│ Subject: ⚠️ Your site has X issues - Protection needed      │
│ Content:                                                     │
│  • "Your site is exposed" messaging                          │
│  • Critical finding preview                                  │
│  • Risk breakdown                                            │
│  • Protection status: INACTIVE                               │
│  • CTA: Activate protection (upgrade)                        │
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│ Quota Alert: 2 Remaining                                     │
├──────────────────────────────────────────────────────────────┤
│ Subject: ⚡ 2 scans remaining - don't let them expire       │
│ Content:                                                     │
│  • Usage meter (visual)                                      │
│  • User's websites with scan buttons                         │
│  • Ideas for using remaining scans                           │
│  • Reset date displayed                                      │
│  • Upgrade hint (for Basic users)                            │
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│ Quota Alert: 1 Remaining                                     │
├──────────────────────────────────────────────────────────────┤
│ Subject: 🔴 Last scan remaining - use before [date]         │
│ Content:                                                     │
│  • High urgency messaging                                    │
│  • Usage meter (critical state)                              │
│  • Quick action buttons                                      │
│  • Reset countdown                                           │
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│ 5-Day Reset Reminder                                         │
├──────────────────────────────────────────────────────────────┤
│ Subject: 📅 X unused scans expire in 5 days                 │
│ Content:                                                     │
│  • "Don't leave value on the table"                          │
│  • Suggestions for using scans                               │
│  • Quick links to websites                                   │
│  • Exact reset date/time                                     │
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│ 24-Hour Final Reminder                                       │
├──────────────────────────────────────────────────────────────┤
│ Subject: ⏰ Final reminder: X scans expire tomorrow          │
│ Content:                                                     │
│  • "Last chance" urgency                                     │
│  • Quick scan ideas                                          │
│  • One-click scan buttons                                    │
│  • "Resets at midnight" countdown                            │
└──────────────────────────────────────────────────────────────┘


┌─────────────────────────────────────────────────────────────────┐
│  SMTP FLOW (MS365)                                               │
└─────────────────────────────────────────────────────────────────┘

    Email Triggered
           ↓
    ┌─────────────────┐
    │ emailService.js │
    │ sends via       │
    │ nodemailer      │
    └────────┬────────┘
             ↓
    ┌─────────────────┐
    │ Connect to:     │
    │ smtp.office365  │
    │ .com:587        │
    └────────┬────────┘
             ↓
    ┌─────────────────┐
    │ Authenticate    │
    │ with SMTP_USER  │
    │ & SMTP_PASS     │
    └────────┬────────┘
             ↓
    ┌─────────────────┐
    │ Send Email      │
    │ (STARTTLS)      │
    └────────┬────────┘
             ↓
    ┌─────────────────┐
    │ Get Message ID  │
    │ from MS365      │
    └────────┬────────┘
             ↓
    ┌─────────────────┐
    │ Log to          │
    │ email_events    │
    └─────────────────┘
```

## 📊 Email Statistics Dashboard (Conceptual)

```
┌─────────────────────────────────────────────────────────────────┐
│  LAST 7 DAYS                                                     │
└─────────────────────────────────────────────────────────────────┘

Email Type                  | Total | Sent | Failed | Rate
─────────────────────────────────────────────────────────────
welcome_confirmation        |   45  |  45  |   0    | 100%
Scan report (paid users)    |   89  |  88  |   1    | 98.9%
Trial scan teaser           |   12  |  12  |   0    | 100%
scan_quota_2_remaining      |    8  |   8  |   0    | 100%
scan_quota_1_remaining      |    3  |   3  |   0    | 100%
scan_quota_5_day_reminder   |    5  |   5  |   0    | 100%
scan_quota_24_hour_reminder |    2  |   2  |   0    | 100%
─────────────────────────────────────────────────────────────
TOTAL                       |  164  | 163  |   1    | 99.4%
```

## 🔍 Monitoring Queries

```sql
-- Check recent activity
SELECT 
  DATE_TRUNC('day', sent_at) as day,
  email_type,
  COUNT(*) as count
FROM email_events
WHERE sent_at >= NOW() - INTERVAL '7 days'
GROUP BY day, email_type
ORDER BY day DESC, count DESC;

-- Find problem users (email failures)
SELECT 
  u.email,
  u.name,
  COUNT(*) as failed_attempts
FROM email_events e
JOIN users u ON e.user_id = u.id
WHERE e.status = 'failed'
  AND e.sent_at >= NOW() - INTERVAL '30 days'
GROUP BY u.email, u.name
HAVING COUNT(*) > 2;

-- Quota email effectiveness
SELECT 
  email_type,
  COUNT(DISTINCT user_id) as unique_users,
  COUNT(*) as total_sent
FROM email_events
WHERE email_type LIKE 'scan_quota%'
  AND sent_at >= NOW() - INTERVAL '30 days'
GROUP BY email_type;
```

---

**This visual guide shows the complete email system flow from trigger to delivery.**
