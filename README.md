# Sentinel.ai - MVP

Automated Legal & Accessibility Risk Intelligence for Websites

## Overview

Sentinel.ai scans websites and compares observable technical signals against applicable privacy and accessibility laws to surface potential legal risk indicators and remediation steps.

## Tech Stack

- **Frontend**: Next.js 14, React, TypeScript, Tailwind CSS
- **Backend**: Node.js, Express
- **Database**: PostgreSQL
- **Queue**: Redis (optional for MVP)
- **Web Scraping**: Playwright, Cheerio
- **Payments**: Stripe

## Setup Instructions

### Prerequisites

- Node.js 18+ 
- PostgreSQL 14+
- Redis (optional for MVP)
- Playwright browsers (installed automatically)

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Database

Create a PostgreSQL database:

```bash
createdb sentinel
```

Or using psql:

```sql
CREATE DATABASE sentinel;
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

Required variables:
- `DATABASE_URL`: PostgreSQL connection string
- `JWT_SECRET`: Secret key for JWT tokens
- `STRIPE_SECRET_KEY`: Stripe secret key (for payments)
- `STRIPE_WEBHOOK_SECRET`: Stripe webhook secret
- `NEXT_PUBLIC_API_URL`: Backend API URL (default: http://localhost:3001)

### 4. Run Database Migrations

```bash
npm run db:migrate
```

This creates all necessary tables.

### 5. Seed Database with Laws and Rules

```bash
npm run db:seed
```

This populates the database with:
- Legal frameworks (GDPR, ADA, CalOPPA, COPPA, ePrivacy)
- Compliance rules for each framework

### 6. Install Playwright Browsers

```bash
npx playwright install chromium
```

### 7. Start Development Servers

**Terminal 1 - Backend API:**
```bash
npm run server
```

The backend will run on `http://localhost:3001`

**Terminal 2 - Frontend:**
```bash
npm run dev
```

The frontend will run on `http://localhost:3000`

## Project Structure

```
sentinel/
├── app/                    # Next.js app directory
│   ├── dashboard/         # User dashboard
│   ├── scan/[id]/         # Scan results page
│   ├── login/             # Login page
│   ├── register/          # Registration page
│   └── page.tsx           # Landing page
├── server/                # Backend API
│   ├── db/               # Database setup
│   │   ├── connection.js  # DB connection pool
│   │   ├── migrate.js     # Migration runner
│   │   ├── schema.sql     # Database schema
│   │   └── seed.js        # Seed data
│   ├── middleware/       # Express middleware
│   │   └── auth.js        # JWT authentication
│   ├── routes/           # API routes
│   │   ├── auth.js       # Authentication endpoints
│   │   ├── scans.js      # Scan management
│   │   └── reports.js    # Report generation
│   ├── services/         # Business logic
│   │   ├── scanner.js    # Website crawler
│   │   ├── jurisdiction.js # Jurisdiction detection
│   │   ├── ruleEngine.js  # Rule evaluation
│   │   └── riskScorer.js  # Risk calculation
│   └── index.js          # Express app entry
├── lib/                   # Shared utilities
│   └── api.ts            # API client
└── prd.md                # Product requirements
```

## Core Workflow

1. **User Registration/Login**: Users create accounts with optional company location
2. **Create Scan**: User submits a website URL
3. **Website Crawling**: System crawls homepage, privacy policy, terms, contact pages
4. **Data Extraction**: Extracts forms, images, scripts, cookies, DOM structure
5. **Jurisdiction Detection**: Determines applicable laws based on:
   - User's company location
   - Website TLD
   - Language detection
   - Content analysis
6. **Rule Evaluation**: Compares website data against legal compliance rules
7. **Risk Scoring**: Calculates risk score based on findings severity
8. **Report Generation**: Creates detailed report with findings and remediation steps

## Supported Legal Frameworks

### United States
- **CalOPPA**: California Online Privacy Protection Act
- **ADA**: Americans with Disabilities Act (WCAG-based)
- **COPPA**: Children's Online Privacy Protection Act (conditional)

### European Union
- **GDPR**: General Data Protection Regulation
- **ePrivacy**: Cookie Consent Requirements

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user (requires auth)

### Scans
- `POST /api/scans` - Create new scan (requires auth)
- `GET /api/scans` - List user's scans (requires auth)
- `GET /api/scans/:id` - Get scan details (requires auth)

### Reports
- `GET /api/reports/:scanId` - Get detailed report (requires auth)

## Database Schema

- **users**: User accounts
- **subscriptions**: User subscription plans
- **websites**: Scanned websites
- **scans**: Scan records
- **findings**: Individual compliance findings
- **laws**: Legal frameworks
- **rules**: Compliance rules per law

## Development Notes

- Scans run asynchronously - the API returns immediately with a pending status
- Frontend polls for scan completion
- Risk scoring: Low=1, Medium=3, High=5 points
- Risk levels: Low (0-5), Moderate (6-15), High (16+)

## Deploy to Fly.io

- **Backend (sentinel-api):** [FLY_DEPLOY_SETUP.md](./FLY_DEPLOY_SETUP.md) — GitHub Actions + deploy token.
- **Database (sentinel-api-db):** [FLY_POSTGRES_SETUP.md](./FLY_POSTGRES_SETUP.md) — run `./scripts/setup-fly-postgres.sh` to fix "hasn't been deployed yet" and attach Postgres.

## Next Steps (Future Enhancements)

- [x] Stripe payment integration (subscriptions) ✅
- [x] PDF report generation ✅
- [x] Email report delivery ✅ **NEW!**
- [x] OAuth Google login ✅
- [ ] Redis queue for scan processing
- [ ] Rate limiting per user plan
- [x] Scheduled/recurring scans ✅
- [ ] API access for agencies

## Email System

Sentinel now includes a comprehensive email system powered by MS365 (sentinel-agency.com):

### Features
- ✅ **Automatic Scan Reports**: Paid users receive detailed PDF reports via email
- ✅ **Welcome Emails**: Sent to all new users upon signup
- ✅ **Quota Alerts**: Smart reminders when scans are running low
- ✅ **Trial Scan Teasers**: Free users get upgrade prompts

### Quick Setup
```bash
# Run the setup script
./scripts/setup-ms365-email.sh

# Test the configuration
node scripts/test-email.js
```

### Documentation
- **Quick Start**: [EMAIL_QUICK_START.md](./EMAIL_QUICK_START.md) - 5-minute setup
- **Setup Checklist**: [EMAIL_SETUP_CHECKLIST.md](./EMAIL_SETUP_CHECKLIST.md) - Complete verification
- **Implementation Guide**: [EMAIL_IMPLEMENTATION_SUMMARY.md](./EMAIL_IMPLEMENTATION_SUMMARY.md) - Full details
- **Quick Reference**: [EMAIL_QUICK_REFERENCE.md](./EMAIL_QUICK_REFERENCE.md) - Common tasks
- **System Architecture**: [EMAIL_SYSTEM.md](./EMAIL_SYSTEM.md) - Technical details

### Required Environment Variables
```bash
SMTP_HOST=smtp.office365.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=noreply@sentinel-agency.com
SMTP_PASS=your-password
EMAIL_FROM=Sentinel Agency <noreply@sentinel-agency.com>
```

## License

Private - All rights reserved






