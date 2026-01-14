# Subscription & Anti-Churn Implementation Summary

This document summarizes the implementation of Stripe subscriptions and anti-churn features according to `sub-and-antichurn.md`.

## What Was Implemented

### 1. Database Schema Updates (`server/db/schema.sql`)

**Subscriptions Table:**
- Added `billing_interval` (monthly/annual)
- Added `canceled_at` and `cancel_at_period_end` for cancellation tracking
- Updated plan types to include: free, basic, pro, agency, enterprise
- Added unique constraint on `user_id` (one subscription per user)

**Websites Table:**
- Added `free_scan_used` flag (tracks if free scan was used for this website)
- Added `baseline_scan_id` and `baseline_hash` for change detection

**New Tables:**
- `risk_score_history` - Tracks risk scores over time for trend analysis
- `alerts` - Stores alerts for risk increases and new violations
- `scan_quotas` - Tracks monthly scan counts per user/website

### 2. Subscription Plans Configuration (`server/services/subscriptionPlans.js`)

Defines all plans with their features and limits:

- **Free**: 1 scan per site, ADA only, 50 pages max
- **Basic** ($29.99/mo): 2 scans/month, ADA only, 50 pages max
- **Pro** ($79.99/mo): 4 scans/month (weekly), ADA + Privacy, 200 pages max, alerts, exports
- **Agency** ($199/mo): 10 scans/month, up to 10 websites, 500 pages max
- **Enterprise**: Custom pricing, unlimited

Annual plans get 2 months free (10 months = 2 months free).

### 3. Subscription Service (`server/services/subscription.js`)

Helper functions for:
- Getting user's subscription plan
- Checking if user can create scans (quota limits, free scan tracking)
- Incrementing scan quotas
- Checking feature access (privacy scan, alerts, exports)

### 4. Stripe Integration (`server/routes/stripe.js`)

**Endpoints:**
- `POST /api/stripe/create-checkout-session` - Create checkout (supports all plans, annual/monthly)
- `POST /api/stripe/webhook` - Handle Stripe webhooks
- `GET /api/stripe/subscription` - Get subscription status
- `POST /api/stripe/create-portal-session` - Customer portal (for cancellation/management)
- `POST /api/stripe/cancel-subscription` - Cancel subscription (with anti-churn risk display)
- `POST /api/stripe/resume-subscription` - Resume canceled subscription
- `GET /api/stripe/plans` - Get available plans

**Features:**
- Annual billing default (2 months free)
- All 4 plans supported (basic, pro, agency, enterprise)
- Comprehensive webhook handling (subscription updates, payments, cancellations)
- Anti-churn cancellation flow (shows current risk before canceling)
- Customer portal integration

### 5. Scans Route Updates (`server/routes/scans.js`)

**Plan Limit Enforcement:**
- Checks subscription before creating scan
- Enforces max pages per scan based on plan
- Tracks and enforces monthly scan quotas
- Free scan tracking (1 per site)

**Change Detection:**
- Generates baseline hash from scan data
- Compares new scans with baseline
- Tracks baseline scan for comparison

**Integration with Services:**
- Uses subscription service for limits
- Records risk scores in history
- Creates alerts for risk increases
- Filters findings by plan (free/basic = ADA only)

### 6. Alerts Service (`server/services/alerts.js`)

Creates and manages alerts:
- Risk increase alerts
- New violation alerts
- Only creates alerts for plans that support them (Pro+)
- Unread alerts tracking

**Endpoints (`server/routes/alerts.js`):**
- `GET /api/alerts` - Get unread alerts
- `POST /api/alerts/:id/read` - Mark alert as read
- `POST /api/alerts/read-all` - Mark all alerts as read

### 7. Risk Tracking Service (`server/services/riskTracking.js`)

Tracks risk scores over time:
- Records risk scores in history
- Calculates trends (increasing/decreasing/stable)
- Tracks days since last high-risk issue
- Baseline hash generation and comparison

### 8. Frontend API Client (`lib/api.ts`)

Added subscription and billing endpoints:
- `getSubscription()` - Get current subscription
- `getPlans()` - Get available plans
- `createCheckoutSession()` - Create checkout session
- `createPortalSession()` - Open customer portal
- `cancelSubscription()` - Cancel subscription
- `resumeSubscription()` - Resume subscription
- `getUnreadAlerts()` - Get alerts
- `markAlertRead()` - Mark alert as read
- `markAllAlertsRead()` - Mark all alerts as read

## Environment Variables Required

Add these to your `.env` file:

```env
# Stripe
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Stripe Price IDs (create products/prices in Stripe dashboard)
STRIPE_BASIC_MONTHLY_PRICE_ID=price_...
STRIPE_BASIC_ANNUAL_PRICE_ID=price_...
STRIPE_PRO_MONTHLY_PRICE_ID=price_...
STRIPE_PRO_ANNUAL_PRICE_ID=price_...
STRIPE_AGENCY_MONTHLY_PRICE_ID=price_...
STRIPE_AGENCY_ANNUAL_PRICE_ID=price_...
```

## Database Migration

Run the migration to add new tables and columns:

```bash
npm run db:migrate
```

Or manually run `server/db/schema.sql` (it uses `IF NOT EXISTS` so it's safe to run multiple times).

## Key Features Implemented

### ✅ Subscription Plans
- All 4 plans (Free, Basic, Pro, Agency)
- Annual billing default (2 months free)
- Monthly option available

### ✅ Plan Limits Enforcement
- Max pages per scan
- Scans per month quotas
- Feature restrictions (privacy scan, alerts, exports)
- Free scan tracking (1 per site)

### ✅ Change Detection
- Baseline scan tracking
- Hash comparison for change detection
- Detects page, script, form, and cookie changes

### ✅ Risk Score Tracking
- Historical risk scores
- Trend analysis (increasing/decreasing/stable)
- Days since last high-risk issue

### ✅ Alerts System
- Risk increase alerts
- New violation alerts
- Only for Pro+ plans
- Unread tracking

### ✅ Anti-Churn Features
- Cancellation shows current risk score
- Cancel at period end (keeps access until period ends)
- Resume subscription option
- Customer portal for self-service

### ✅ Stripe Integration
- Webhook handling
- Customer portal
- Subscription management
- Payment handling

## Next Steps

1. **Create Stripe Products & Prices**: In Stripe Dashboard, create products and prices for each plan (monthly and annual)
2. **Set Environment Variables**: Add all Stripe keys and price IDs
3. **Configure Webhook**: Set up Stripe webhook endpoint at `/api/stripe/webhook`
4. **Test Subscription Flow**: Test checkout, webhooks, and cancellation
5. **Frontend Integration**: Build UI for subscription management, plans page, and alerts

## Notes

- Free plan allows 1 scan per site (tracked per website)
- Annual plans default (2 months free = 10 months pricing)
- Alerts only work for Pro+ plans
- Change detection compares baseline hash for efficiency
- Risk score history enables trend analysis and anti-churn messaging






