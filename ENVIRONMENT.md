# Environment Variables Configuration

This document describes all environment variables needed to run Sentinel.ai.

## Quick Start

1. Copy the example below to a `.env` file in the project root
2. Fill in the required values
3. Never commit your `.env` file to version control

## Required Variables

### Application

```bash
NODE_ENV=development          # development, production
PORT=3001                     # Backend server port

# Frontend URL (for CORS and email links)
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:3001
```

### Database

```bash
# PostgreSQL connection string
# Format: postgresql://user:password@host:port/database
DATABASE_URL=postgresql://postgres:password@localhost:5432/sentinel
```

### Authentication

```bash
# JWT secret for signing tokens (use a long random string)
JWT_SECRET=your-super-secret-jwt-key-change-in-production

# Session secret (for OAuth)
SESSION_SECRET=your-session-secret-key-change-in-production
```

## Optional Variables

### Google OAuth

Create credentials at: https://console.cloud.google.com/apis/credentials

```bash
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_CALLBACK_URL=http://localhost:3001/api/auth/google/callback
```

### Stripe Payments

Get keys from: https://dashboard.stripe.com/apikeys

```bash
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret

# Stripe Price IDs (create these in Stripe Dashboard)
STRIPE_PRICE_BASIC_MONTHLY=price_xxx
STRIPE_PRICE_BASIC_ANNUAL=price_xxx
STRIPE_PRICE_PRO_MONTHLY=price_xxx
STRIPE_PRICE_PRO_ANNUAL=price_xxx
STRIPE_PRICE_AGENCY_MONTHLY=price_xxx
STRIPE_PRICE_AGENCY_ANNUAL=price_xxx
```

### Email (SMTP)

For Gmail: Use an App Password, not your regular password.
Enable 2FA, then create App Password at: https://myaccount.google.com/apppasswords

```bash
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
EMAIL_FROM=Sentinel.ai <noreply@sentinel.ai>
```

### Redis (for scan queue)

```bash
USE_SCAN_QUEUE=false          # Set to true to enable background processing
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
```

### Scheduler

```bash
ENABLE_SCHEDULER=false        # Set to true to enable scheduled scans
ENABLE_EMAIL_SCHEDULER=false  # Set to true to enable email notification scheduler
                              # Alternatively, run: node server/workers/emailWorker.js
```

### Scan Settings

```bash
SCAN_WORKER_CONCURRENCY=2     # Scans processed in parallel
```

### Monitoring

```bash
SENTRY_DSN=                   # Sentry DSN for error tracking
```

## Production Deployment

### Fly.io

**App secrets** (set via Fly CLI or dashboard):

```bash
fly secrets set DATABASE_URL="postgresql://..."
fly secrets set JWT_SECRET="..."
fly secrets set SESSION_SECRET="..."
fly secrets set STRIPE_SECRET_KEY="sk_live_..."
fly secrets set STRIPE_WEBHOOK_SECRET="whsec_..."
fly secrets set REDIS_HOST="..."
fly secrets set SMTP_USER="..."
fly secrets set SMTP_PASS="..."
```

**GitHub Actions deploy token:** See [FLY_DEPLOY_SETUP.md](./FLY_DEPLOY_SETUP.md). Use a **deploy token** (`fly tokens create deploy -a sentinel-api -x 999999h`) as `FLY_API_TOKEN` in GitHub Secrets — not a personal auth token.

### Vercel Environment Variables

Set these in the Vercel dashboard under Project Settings > Environment Variables:

- `NEXT_PUBLIC_API_URL` - Your Fly.io backend URL (e.g., https://sentinel-api.fly.dev)
- `NEXT_PUBLIC_APP_URL` - Your Vercel frontend URL (e.g., https://sentinel.ai)

## Security Notes

1. **Never commit secrets to version control**
2. Use strong, unique secrets for JWT_SECRET and SESSION_SECRET (32+ characters)
3. Use production Stripe keys (`sk_live_`) for production
4. Configure proper CORS with NEXT_PUBLIC_APP_URL
5. Enable HTTPS in production
6. Set up database backups
7. Rotate secrets periodically






